const { spawn } = require('child_process');
const path = require('path');

class ReceiptParserService {
  constructor(googleApiKey) {
    this.googleApiKey = googleApiKey;
    this.pythonScript = path.join(__dirname, 'receipt_parser.py');
  }

  async parseReceipt(ocrText) {
    return new Promise((resolve, reject) => {
      // Spawn Python process (use 'python' on Windows, 'python3' on Unix)
      const pythonCommand = process.platform === 'win32' ? 'python' : 'python3';
      const pythonProcess = spawn(pythonCommand, [
        this.pythonScript,
        this.googleApiKey,
        ocrText
      ]);

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(stdout);
            resolve(result);
          } catch (error) {
            reject(new Error(`Failed to parse Python output: ${error.message}`));
          }
        } else {
          reject(new Error(`Python script failed with code ${code}: ${stderr}`));
        }
      });

      pythonProcess.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });

      // Set timeout for large images
      const timeout = setTimeout(() => {
        pythonProcess.kill('SIGTERM');
        setTimeout(() => {
          pythonProcess.kill('SIGKILL'); // Force kill if SIGTERM doesn't work
        }, 5000);
        reject(new Error('Python script timeout - image too large or complex'));
      }, 60000); // 1 minute timeout

      // Clear timeout when process completes
      pythonProcess.on('close', () => {
        clearTimeout(timeout);
      });
    });
  }
}

module.exports = ReceiptParserService;