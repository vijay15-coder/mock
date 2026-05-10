import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import Resume from '../models/Resume.model.js';

export const parseResumePDF = async (pdfBuffer) => {
  try {
    const uint8Array = new Uint8Array(
      pdfBuffer.buffer,
      pdfBuffer.byteOffset,
      pdfBuffer.byteLength
    );
    const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    if (!fullText.trim()) {
      throw new Error('No text could be extracted from the PDF');
    }
    return fullText.trim();
  } catch (error) {
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
};

export const saveResume = async (userId, fileName, extractedText) => {
  return Resume.findOneAndUpdate(
    { userId },
    { userId, fileName, extractedText },
    { upsert: true, new: true, runValidators: true }
  );
};

export const getResume = async (userId) => {
  return Resume.findOne({ userId });
};
