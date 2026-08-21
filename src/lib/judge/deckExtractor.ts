import JSZip from 'jszip';

export interface ExtractedDeck {
  success: boolean;
  text: string;
  pageCount: number;
  perSlideText?: string[];
  error?: string;
}

/**
 * Extracts raw text and slide/page count from uploaded PPTX or PDF files.
 */
export async function extractDeckContent(
  fileBuffer: Buffer,
  fileName: string,
  mimeType?: string
): Promise<ExtractedDeck> {
  const lowerName = fileName.toLowerCase();

  // Reject legacy binary .ppt files with helpful error
  if (lowerName.endsWith('.ppt') && !lowerName.endsWith('.pptx')) {
    return {
      success: false,
      text: '',
      pageCount: 0,
      error: 'Old binary .ppt format detected. Please convert and re-upload as .pptx or .pdf.'
    };
  }

  // 1. PPTX Extraction via JSZip
  if (lowerName.endsWith('.pptx') || mimeType?.includes('presentation')) {
    try {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(fileBuffer);
      const slideFiles = Object.keys(loadedZip.files).filter(path =>
        /^ppt\/slides\/slide\d+\.xml$/i.test(path)
      );

      if (slideFiles.length === 0) {
        return {
          success: false,
          text: '',
          pageCount: 0,
          error: 'No slide content found inside the PPTX archive.'
        };
      }

      // Sort slide files numerically (slide1.xml, slide2.xml, slide10.xml...)
      slideFiles.sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
        const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
        return numA - numB;
      });

      const perSlideText: string[] = [];

      for (const slidePath of slideFiles) {
        const slideXml = await loadedZip.files[slidePath].async('string');
        // Extract all text inside <a:t>...</a:t> XML nodes
        const matches = slideXml.match(/<a:t[^>]*>(.*?)<\/a:t>/gi) || [];
        const cleanText = matches
          .map(m => m.replace(/<[^>]+>/g, '').trim())
          .filter(t => t.length > 0)
          .join(' ');
        perSlideText.push(cleanText);
      }

      const fullText = perSlideText
        .map((txt, idx) => `[Slide ${idx + 1}]\n${txt}`)
        .filter(t => t.trim().length > 0)
        .join('\n\n');

      return {
        success: true,
        text: fullText,
        pageCount: slideFiles.length,
        perSlideText
      };
    } catch (e: any) {
      console.error('Error extracting PPTX slides:', e);
      return {
        success: false,
        text: '',
        pageCount: 0,
        error: `PPTX parsing failed: ${e.message || 'Corrupted file'}`
      };
    }
  }

  // 2. PDF Extraction via pdf-parse or buffer inspection fallback
  if (lowerName.endsWith('.pdf') || mimeType === 'application/pdf') {
    try {
      // Dynamic import pdf-parse to avoid node build issues
      const pdfParse = require('pdf-parse');
      const data = await pdfParse(fileBuffer);

      return {
        success: true,
        text: data.text || '',
        pageCount: data.numpages || 1
      };
    } catch (pdfErr: any) {
      console.warn('pdf-parse fallback triggered:', pdfErr?.message);
      // Light fallback PDF text extractor using regex on buffer text
      try {
        const rawString = fileBuffer.toString('binary');
        const pageMatches = rawString.match(/\/Type\s*\/Page\b/g) || [];
        const pageCount = Math.max(1, pageMatches.length);

        // Simple text extraction from PDF text blocks
        const textBlocks: string[] = [];
        const btBlocks = rawString.match(/BT[\s\S]*?ET/g) || [];
        for (const block of btBlocks) {
          const snippets = block.match(/\((.*?)\)\s*Tj|\[(.*?)\]\s*TJ/g) || [];
          for (const s of snippets) {
            const clean = s.replace(/^[\(\[]|[\)\]]\s*TJ?$/g, '').replace(/\\/g, '');
            if (clean.trim().length > 1) textBlocks.push(clean.trim());
          }
        }

        return {
          success: true,
          text: textBlocks.join(' '),
          pageCount
        };
      } catch (fallbackErr: any) {
        return {
          success: false,
          text: '',
          pageCount: 0,
          error: `PDF extraction error: ${pdfErr.message || 'Invalid PDF'}`
        };
      }
    }
  }

  return {
    success: false,
    text: '',
    pageCount: 0,
    error: 'Unsupported file format. Please upload a .pptx or .pdf presentation file.'
  };
}
