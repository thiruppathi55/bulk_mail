// Mongoose model for storing every bulk mail we send
const mongoose = require("mongoose");

const emailRecordSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  body: { type: String, required: true },
  recipients: [{ type: String }],
  status: { type: String, enum: ["sent", "demo", "failed"], default: "demo" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("EmailRecord", emailRecordSchema);
