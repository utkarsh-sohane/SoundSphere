import fs from 'fs';
import path from 'path';
import formidable from 'formidable';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

// Strip characters that are invalid in Windows/Unix filenames and trim length.
const safeName = (name) =>
  String(name)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'file';

const storeFile = async (file, type, newFilename) => {
  const targetDir = path.join(process.cwd(), 'public', type);
  const ext = path.extname(file.originalFilename || '').toLowerCase();
  const filename = safeName(newFilename) + ext;
  const newPath = path.join(targetDir, filename);
  const webPath = `/${type}/${filename}`;

  fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(file.filepath, newPath);
  fs.unlinkSync(file.filepath);

  return { newPath, webPath };
};

// Middleware to handle multipart uploads with formidable
const handleFormidable = (req, res, next) => {
  const form = formidable({ maxFileSize: MAX_FILE_SIZE });
  form.parse(req, (err, fields, files) => {
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }
    req.fields = fields;
    req.files = files;
    next();
  });
};

// Formidable returns every field as an array; read the first value as a trimmed string.
const fieldValue = (fields, key) => {
  const v = Array.isArray(fields?.[key]) ? fields[key][0] : fields?.[key];
  return typeof v === 'string' ? v.trim() : '';
};

const firstFile = (files, key) => {
  const f = files?.[key];
  return Array.isArray(f) ? f[0] : f;
};

export { storeFile, handleFormidable, fieldValue, firstFile };
