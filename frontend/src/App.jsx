import React, { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, animate } from 'framer-motion';
import { ClipLoader } from 'react-spinners';
import './App.css';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { FiAlertTriangle, FiCheckCircle, FiClipboard, FiFileText, FiInfo, FiUpload } from 'react-icons/fi'; // Added Upload icon

// --- NEW IMPORTS for file reading ---
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/build/pdf';

// --- NEW: PDF.js worker setup ---
// This is required for pdfjs-dist to work in Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;


// --- Constants ---
const API_URL = 'http://127.0.0.1:8000/check-plagiarism';
const COLOR_POSITIVE = '#4ade80';
const COLOR_NEGATIVE = '#f87171';

// --- Animation Variants ---
const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const contentVariants = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 } };

// --- App Component ---
function App() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [fileName, setFileName] = useState(''); // NEW: To show the name of the uploaded file
  
  const finalScore = result ? (result.score * 100) : 0;
  const resultColor = result && result.is_plagiarized ? COLOR_NEGATIVE : COLOR_POSITIVE;

  // --- Main API Submit Function (unchanged) ---
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text) return; // Don't submit if text box is empty
    
    setIsLoading(true);
    setResult(null); 
    setAnimatedScore(0); 

    let apiResponse;
    try {
      const response = await axios.post(API_URL, {
        text: text,
      });
      apiResponse = response.data; 
      setResult(apiResponse); 
    } catch (error) {
      console.error('Error checking plagiarism:', error);
      apiResponse = {
        is_plagiarized: false,
        message: 'Error: Could not connect to the API server.',
        score: 0,
      };
      setResult(apiResponse);
    }
    
    setIsLoading(false); 

    animate(0, apiResponse.score * 100, {
      duration: 1.5, 
      ease: "easeOut",
      onUpdate: (latestValue) => {
        setAnimatedScore(latestValue);
      }
    });
  };

  // --- NEW: File Handling Function ---
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setFileName(file.name); // Show the file name
    setResult(null); // Clear old results
    setText(''); // Clear text area
    setIsLoading(true); // Show a loading message
    
    const reader = new FileReader();

    if (file.type === 'text/plain') {
      // --- Handle .txt files ---
      reader.onload = (e) => {
        setText(e.target.result);
        setIsLoading(false);
      };
      reader.readAsText(file);
    
    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // --- Handle .docx files ---
      reader.onload = (e) => {
        mammoth.extractRawText({ arrayBuffer: e.target.result })
          .then((result) => {
            setText(result.value);
            setIsLoading(false);
          })
          .catch((err) => {
            console.error('Error reading docx:', err);
            setText('Error: Could not read .docx file.');
            setIsLoading(false);
          });
      };
      reader.readAsArrayBuffer(file);

    } else if (file.type === 'application/pdf') {
      // --- Handle .pdf files ---
      reader.onload = (e) => {
        const loadingTask = pdfjsLib.getDocument({ data: e.target.result });
        loadingTask.promise.then((pdf) => {
          let fullText = '';
          const numPages = pdf.numPages;
          
          // Loop through all pages to extract text
          const pagePromises = [];
          for (let i = 1; i <= numPages; i++) {
            pagePromises.push(
              pdf.getPage(i).then((page) => {
                return page.getTextContent().then((textContent) => {
                  return textContent.items.map((item) => item.str).join(' ');
                });
              })
            );
          }
          
          Promise.all(pagePromises).then((pagesText) => {
            fullText = pagesText.join('\n\n'); // Separate pages with newlines
            setText(fullText);
            setIsLoading(false);
          });
        }).catch((err) => {
          console.error('Error reading pdf:', err);
          setText('Error: Could not read .pdf file.');
          setIsLoading(false);
        });
      };
      reader.readAsArrayBuffer(file);
    
    } else {
      // --- Handle unsupported files ---
      setText(`Error: File type "${file.type}" is not supported. Please use .txt, .pdf, or .docx.`);
      setFileName('');
      setIsLoading(false);
    }
  };


  return (
    <div className="App">
      <header className="App-header">
        <h1>Plagiarism Detector 📝</h1>
        <p>Enter text paragraph or upload file to check it against our database.</p>
      </header>

      <main className="main-content">
        
        {/* --- LEFT COLUMN (Input) --- */}
        <div className="left-column">
          <form onSubmit={handleSubmit} className="plagiarism-form">
            <textarea
              className="text-area"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your text here, or upload a file..."
            />
            {fileName && <p style={{ color: '#aaa', margin: 0 }}>Uploaded: {fileName}</p>}
            
            {/* --- NEW: Form Controls (Upload + Submit) --- */}
            <div className="form-controls">
              {/* This is the styled "Upload" button */}
              <label htmlFor="file-upload" className="file-input-label">
                <FiUpload style={{ marginRight: '8px' }} />
                Upload File
              </label>
              {/* This is the hidden, real input button */}
              <input 
                id="file-upload"
                type="file"
                className="file-input-hidden"
                accept=".txt, .pdf, .docx"
                onChange={handleFileChange}
              />
              
              {/* This is the "Check Text" button */}
              <motion.button
                className="submit-button"
                type="submit"
                disabled={isLoading}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {isLoading ? 'Analyzing...' : 'Check Text'}
              </motion.button>
            </div>
          </form>
        </div>

        {/* --- RIGHT COLUMN (Output) --- */}
        <div className="right-column">
          <div className="result-container">
            <AnimatePresence mode="wait">
              
              {isLoading && (
                <motion.div
                  key="loader"
                  className="loading-spinner"
                  variants={contentVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <ClipLoader color="#61dafb" size={50} />
                  <p>Analyzing text...</p>
                </motion.div>
              )}

              {result && !isLoading && (
                <motion.div
                  key="results"
                  variants={contentVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <h2
                    className={`result-header ${result.is_plagiarized ? 'negative' : 'positive'}`}
                  >
                    {result.is_plagiarized ? (
                      <FiAlertTriangle size={30} color={resultColor} />
                    ) : (
                      <FiCheckCircle size={30} color={resultColor} />
                    )}
                    <span>
                      {result.is_plagiarized ? 'Plagiarism Detected!' : 'No Plagiarism Found'}
                    </span>
                  </h2>
                  
                  <motion.div
                    className="result-body"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                  >
                    <motion.div className="score-visual" variants={itemVariants}>
                      <CircularProgressbar
                        value={animatedScore} 
                        text={`${finalScore.toFixed(0)}%`} 
                        styles={buildStyles({
                          pathTransitionDuration: 0.5, 
                          pathColor: resultColor,
                          textColor: resultColor,
                          trailColor: '#444',
                        })}
                      />
                    </motion.div>
                    
                    <motion.div className="score-details" variants={containerVariants}>
                      <motion.div className="detail-item" variants={itemVariants}>
                        <FiInfo size={20} color="#61dafb" />
                        <span>
                          <strong>Message:</strong> {result.message}
                        </span>
                      </motion.div>
                      
                      {result.match_source && (
                        <>
                          <motion.div className="detail-item" variants={itemVariants}>
                            <FiFileText size={20} color="#61dafb" />
                            <span>
                              <strong>Source File:</strong> {result.match_source}
                            </span>
                          </motion.div>
                          
                          <motion.p className="match-text-header" variants={itemVariants}>
                            Closest Match Found:
                          </motion.p>
                          <motion.blockquote className="matched-text" variants={itemVariants}>
                            {result.match_text}
                          </motion.blockquote>
                        </>
                      )}
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}

              {!result && !isLoading && (
                <motion.div
                  key="placeholder"
                  className="placeholder-container"
                  variants={contentVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <FiClipboard size={40} />
                  <p>Your results will appear here</p>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;