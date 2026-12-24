// Bulk Mail App - backend server
// Node.js + Express + Nodemailer + MongoDB (Mongoose)
// Author: Thiruppathi Selvam

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");
const EmailRecord = require("./models/EmailRecord");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ---- MongoDB connection (optional in demo mode) ----
let mongoConnected = false;
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => { mongoConnected = true; console.log("MongoDB connected"); })
    .catch((err) => console.log("MongoDB connection failed:", err.message));
} else {
  console.log("MONGO_URI not set - history will be kept in memory (demo mode)");
}

// In-memory history, used when MongoDB is not configured
const memoryHistory = [];

async function saveRecord(record) {
  if (mongoConnected) {
    await EmailRecord.create(record);
  } else {
    memoryHistory.unshift({ ...record, createdAt: new Date() });
  }
}

// ---- Mail transporter (optional in demo mode) ----
const smtpReady = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;
let transporter = null;
if (smtpReady) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  console.log("SMTP configured - real emails will be sent");
} else {
  console.log("SMTP not configured - running in DEMO mode, no real emails");
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, demo: !smtpReady, mongo: mongoConnected });
});

// Send bulk mail
app.post("/api/send-bulk-mail", async (req, res) => {
  try {
    let { recipients, subject, body } = req.body;

    // Accept recipients as an array or as a comma/new-line separated string
    if (typeof recipients === "string") {
      recipients = recipients.split(/[\s,]+/).filter(Boolean);
    }
    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ success: false, message: "At least one recipient email is required." });
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalid = recipients.filter((em) => !emailPattern.test(em));
    if (invalid.length > 0) {
      return res.status(400).json({ success: false, message: "Invalid email(s): " + invalid.join(", ") });
    }
    if (!subject || !subject.trim()) {
      return res.status(400).json({ success: false, message: "Subject is required." });
    }
    if (!body || !body.trim()) {
      return res.status(400).json({ success: false, message: "Message body is required." });
    }

    if (!smtpReady) {
      // Demo mode: log it, save the record, and reply clearly
      console.log("[DEMO] Bulk mail to:", recipients.join(", "), "| Subject:", subject);
      await saveRecord({ subject, body, recipients, status: "demo" });
      return res.json({
        success: true,
        demo: true,
        message: "Demo mode: email saved for " + recipients.length +
                 " recipient(s). Add SMTP details in .env to send real emails."
      });
    }

    // Real mode: send the mail to each recipient
    for (const to of recipients) {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        text: body
      });
      console.log("Mail sent to", to);
    }
    await saveRecord({ subject, body, recipients, status: "sent" });
    res.json({ success: true, demo: false, message: "Email sent successfully to " + recipients.length + " recipient(s)." });
  } catch (err) {
    console.error("Send bulk mail error:", err.message);
    try {
      await saveRecord({
        subject: req.body.subject || "(no subject)",
        body: req.body.body || "",
        recipients: Array.isArray(req.body.recipients) ? req.body.recipients : [],
        status: "failed"
      });
    } catch (saveErr) {
      console.error("Could not save failed record:", saveErr.message);
    }
    res.status(500).json({ success: false, message: "Failed to send email: " + err.message });
  }
});

// Email history (latest first)
app.get("/api/history", async (req, res) => {
  try {
    const history = mongoConnected
      ? await EmailRecord.find().sort({ createdAt: -1 }).limit(20)
      : memoryHistory.slice(0, 20);
    res.json({ success: true, history });
  } catch (err) {
    console.error("History error:", err.message);
    res.status(500).json({ success: false, message: "Could not load history." });
  }
});

app.listen(PORT, () => console.log("Bulk Mail server running on http://localhost:" + PORT));
