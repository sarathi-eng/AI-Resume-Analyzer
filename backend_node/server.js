import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { init } from '@heyputer/puter.js/src/init.cjs';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

// Initialize Puter.js with auth token
const puterAuthToken = process.env.PUTER_AUTH_TOKEN;
if (!puterAuthToken) {
    console.warn("WARNING: PUTER_AUTH_TOKEN is not set in the environment.");
}
const puter = init(puterAuthToken);

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // limit each IP to 50 requests per windowMs
    message: { detail: 'Too many requests, please try again later.' }
});

app.use('/api/', limiter);

// Multer setup for temporary file uploads
const upload = multer({ dest: 'uploads/' });

// Authorization Middleware
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const backendToken = process.env.API_AUTH_TOKEN;

    // If no API_AUTH_TOKEN is set in backend, we skip auth for ease of use,
    // but in production it should be set.
    if (!backendToken) {
        return next();
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ detail: 'Unauthorized. Missing or invalid Bearer token.' });
    }

    const token = authHeader.split(' ')[1];
    if (token !== backendToken) {
        return res.status(403).json({ detail: 'Forbidden. Invalid token.' });
    }

    next();
};

app.use('/api/', authMiddleware);

app.post('/api/analyze', upload.single('resume_pdf'), async (req, res) => {
    try {
        const file = req.file;
        const jobDescription = req.body.job_description;

        if (!file) {
            return res.status(400).json({ detail: "Please upload a PDF resume." });
        }
        if (!jobDescription) {
            return res.status(400).json({ detail: "Missing job description." });
        }

        // 1. Upload file to Puter FS temporarily
        const originalName = file.originalname || 'resume.pdf';
        const fileExt = path.extname(originalName) || '.pdf';
        const puterFilename = `temp_resume_${Date.now()}${fileExt}`;

        const fileData = fs.readFileSync(file.path);

        console.log(`Uploading ${puterFilename} to Puter...`);
        const puterFile = await puter.fs.write(puterFilename, fileData);
        const uploadedPath = puterFile.path;
        req.puterUploadedPath = uploadedPath; // Save to req for the finally block

        console.log(`Uploaded to Puter at: ${uploadedPath}. Analyzing...`);

        // 2. Analyze with Puter AI
        const systemPrompt = `You are an expert technical recruiter and resume reviewer.
You will be provided with a candidate's resume (as a PDF file) and a target job description.

Your task is to analyze the resume against the job description and output a JSON object exactly matching this schema:
{
  "matching_score": <int 0-100>,
  "missing_skills": ["<skill1>", "<skill2>"],
  "suggested_improvements": ["<suggestion1>", "<suggestion2>"],
  "extracted": {
    "skills": ["<skill>"],
    "education": ["<degree/school>"],
    "experience": ["<company/role>"]
  }
}

Do not include any other text, markdown formatting, or explanations. Just output the JSON.`;

        const completionResponse = await puter.ai.chat([
            {
                role: 'system',
                content: systemPrompt
            },
            {
                role: 'user',
                content: [
                    {
                        type: 'file',
                        puter_path: uploadedPath
                    },
                    {
                        type: 'text',
                        text: `Target Job Description:\n${jobDescription}`
                    }
                ]
            }
        ], { model: 'claude-3-5-sonnet' }); // Use Claude 3.5 Sonnet as it reliably supports file inputs

        let completionText = typeof completionResponse === 'string' ? completionResponse : completionResponse?.message?.content[0]?.text || completionResponse?.message?.content;

        if (!completionText && completionResponse?.toString) {
             completionText = completionResponse.toString();
        }

        // 4. Parse the AI response and return
        let resultJson;
        try {
            // Attempt to parse out json if it included backticks
            const match = completionText.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
            if (match) {
                resultJson = JSON.parse(match[1]);
            } else {
                // Find first '{' and last '}'
                const start = completionText.indexOf('{');
                const end = completionText.lastIndexOf('}');
                if (start !== -1 && end !== -1 && end > start) {
                    resultJson = JSON.parse(completionText.substring(start, end + 1));
                } else {
                    throw new Error("Could not extract JSON from response");
                }
            }
        } catch (parseErr) {
            console.error("Failed to parse AI response:", completionText);
            return res.status(502).json({ detail: "AI returned an invalid response format." });
        }

        res.json(resultJson);

    } catch (err) {
        console.error("Analysis Error:", err);
        res.status(500).json({ detail: err.message || "An error occurred during analysis." });
    } finally {
        const file = req.file;
        const uploadedPath = req.puterUploadedPath; // We'll save it to req for finally block

        // 3. Delete temporary file from Puter
        if (uploadedPath) {
            try {
                await puter.fs.delete(uploadedPath);
            } catch (delErr) {
                console.error(`Failed to delete temporary Puter file ${uploadedPath}:`, delErr);
            }
        }

        // Delete temporary local file
        if (file && file.path) {
            try {
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            } catch (delErr) {
                console.error(`Failed to delete temporary local file ${file.path}:`, delErr);
            }
        }
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ ok: true });
});

// Start the server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
