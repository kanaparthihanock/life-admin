require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { generateBudgetReply } = require('./utils/budgetAdvisor');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const META_FILE = path.join(DATA_DIR, 'uploads.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(META_FILE)) {
  fs.writeFileSync(META_FILE, JSON.stringify([], null, 2));
}

function readUploadsMeta() {
  try {
    const raw = fs.readFileSync(META_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeUploadsMeta(list) {
  fs.writeFileSync(META_FILE, JSON.stringify(list, null, 2));
}

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.pdf']);
const ALLOWED_MODULES = new Set([
  'profile',
  'family',
  'vehicles',
  'documents',
  'bills',
  'health',
  'expenses',
  'general',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const rawModule = (req.body?.module || req.query?.module || 'general').toLowerCase();
    const moduleName = ALLOWED_MODULES.has(rawModule) ? rawModule : 'general';
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    const safeBase = path
      .basename(file.originalname || 'file', ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    cb(null, `${moduleName}_${unique}_${safeBase}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIME.has(mime) || ALLOWED_EXT.has(ext)) cb(null, true);
    else cb(new Error('Only JPG, JPEG, PNG, and PDF files are allowed.'));
  },
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'LifeAdmin Backend',
    aiMode: process.env.GEMINI_API_KEY ? 'gemini' : 'builtin',
  });
});

app.post('/api/uploads', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size must be 5 MB or smaller.'
          : err.message || 'File upload failed.';
      return res.status(400).json({ ok: false, error: msg });
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, error: 'Please select a file to upload.' });
    }

    const rawModule = (req.body?.module || req.query?.module || 'general').toLowerCase();
    const moduleName = ALLOWED_MODULES.has(rawModule) ? rawModule : 'general';
    const meta = {
      id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: req.file.originalname,
      storedName: req.file.filename,
      type: req.file.mimetype,
      size: req.file.size,
      module: moduleName,
      recordId: req.body?.recordId || '',
      url: `/uploads/${req.file.filename}`,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };

    const all = readUploadsMeta();
    all.unshift(meta);
    writeUploadsMeta(all);
    return res.status(201).json({ ok: true, file: meta });
  });
});

app.get('/api/uploads', (req, res) => {
  const moduleFilter = (req.query?.module || '').toLowerCase();
  const all = readUploadsMeta();
  const filtered = moduleFilter ? all.filter((f) => f.module === moduleFilter) : all;
  res.json({ ok: true, files: filtered });
});

app.delete('/api/uploads/:id', (req, res) => {
  const { id } = req.params;
  const all = readUploadsMeta();
  const target = all.find((f) => f.id === id);
  if (!target) {
    return res.status(404).json({ ok: false, error: 'File record not found.' });
  }
  const filePath = path.join(UPLOADS_DIR, path.basename(target.storedName));
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      // ignore
    }
  }
  writeUploadsMeta(all.filter((f) => f.id !== id));
  return res.json({ ok: true });
});

// Interactive LifeAdmin AI Assistant
app.post('/api/chat', async (req, res) => {
  const { message, history = [], financialContext = {} } = req.body || {};

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ ok: false, error: 'Please type a message first.' });
  }

  const cleanMessage = message.trim();
  const smartResult = generateBudgetReply(cleanMessage, financialContext);
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (apiKey) {
    try {
      const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
      const contextSummary = JSON.stringify({
        currency: financialContext.currency || 'INR',
        monthlySpend: financialContext.monthlySpend ?? 0,
        pendingBillsCount: financialContext.pendingBillsCount ?? 0,
        pendingBillsTotal: financialContext.pendingBillsTotal ?? 0,
        pendingBills: (financialContext.pendingBills || []).slice(0, 5),
        topCategory: financialContext.topCategory || '',
        pendingTasksCount: (financialContext.pendingTasks || []).length,
        pendingTasks: (financialContext.pendingTasks || []).slice(0, 5),
        expiringDocsCount: (financialContext.expiringDocs || []).length,
        vehicleAlertsCount: (financialContext.vehicleAlerts || []).length,
        pendingMedsCount: (financialContext.pendingMeds || []).length,
        upcomingApptsCount: (financialContext.upcomingAppts || []).length,
        familyMembersCount: (financialContext.familyMembers || []).length,
      });

      const systemPrompt = [
        'You are the friendly LifeAdmin Assistant inside a personal & family management app.',
        'Help users with EVERYTHING: saving money, dividing monthly salary/income (50/30/20 or 60/20/20), expense tracking, bills, tasks, documents, vehicles, health reminders, family responsibilities, calculations, and general everyday questions.',
        'Keep replies short, calm, practical, and clearly formatted with bullet points.',
        'For investments or medical topics, provide general educational/organizational info only.',
        `Live user context: ${contextSummary}`,
      ].join(' ');

      const contents = [
        ...history
          .slice(-6)
          .filter((h) => h && h.text)
          .map((h) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: String(h.text).slice(0, 1200) }],
          })),
        { role: 'user', parts: [{ text: cleanMessage }] },
      ];

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.6, maxOutputTokens: 650 },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const aiText =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim() || '';

        if (aiText) {
          return res.json({
            ok: true,
            reply: aiText,
            breakdown: smartResult.breakdown || null,
            actions: smartResult.actions || [],
            followUps: smartResult.followUps || [],
            source: 'gemini',
          });
        }
      }
    } catch (err) {
      // Fall through cleanly to built-in assistant
    }
  }

  return res.json({
    ok: true,
    reply: smartResult.reply,
    breakdown: smartResult.breakdown || null,
    actions: smartResult.actions || [],
    followUps: smartResult.followUps || [],
    source: 'builtin',
  });
});

app.listen(PORT, () => {
  console.log(`LifeAdmin backend running at http://localhost:${PORT}`);
  console.log(`AI Assistant mode: ${process.env.GEMINI_API_KEY ? 'Gemini API' : 'Built-in Smart Assistant'}`);
});
