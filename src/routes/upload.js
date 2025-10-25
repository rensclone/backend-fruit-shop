import express from 'express';
import multer from 'multer';
import path from 'path';

const router = express.Router();

// Konfigurasi storage multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(process.cwd(), 'uploads');
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// Endpoint upload
router.post('/', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const url = `/uploads/${req.file.filename}`;
  console.log('✅ File uploaded:', req.file.path);
  res.status(201).json({ url });
});

export default router;