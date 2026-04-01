import React, { useState, useEffect, useMemo } from 'react';
import { X, Download, ExternalLink, Tag as TagIcon, Plus, XCircle, Play, Music, FileText as FileTextIcon, Presentation, FileSpreadsheet } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileMetadata, UserProfile } from '../types';
import { cn } from '../lib/utils';
import FileIcon from './FileIcon';
import TaskList from './TaskList';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import DocViewer, { DocViewerRenderers } from "react-doc-viewer";

interface FilePreviewProps {
  file: FileMetadata;
  profile: UserProfile;
  onClose: () => void;
}

export default function FilePreview({ file, profile, onClose }: FilePreviewProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  useEffect(() => {
    const isText = file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.json');
    if (isText) {
      setLoading(true);
      fetch(file.url)
        .then(res => res.text())
        .then(text => {
          setTextContent(text);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching text content:', err);
          setTextContent('Error loading file content.');
          setLoading(false);
        });
    }
  }, [file.url, file.type, file.name]);

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = file.type.startsWith('audio/');
  const isPDF = file.type === 'application/pdf' || file.name.endsWith('.pdf');
  const isOffice = useMemo(() => {
    const officeExtensions = ['.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt'];
    return officeExtensions.some(ext => file.name.toLowerCase().endsWith(ext)) || 
           file.type.includes('officedocument') || 
           file.type.includes('msword') || 
           file.type.includes('ms-excel') || 
           file.type.includes('ms-powerpoint');
  }, [file.name, file.type]);

  const isCAD = useMemo(() => {
    const cadExtensions = ['.dwg', '.dxf', '.step', '.stp', '.stl', '.obj', '.fbx'];
    return cadExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
  }, [file.name]);

  const isCode = useMemo(() => {
    const codeExtensions = ['.js', '.ts', '.tsx', '.jsx', '.html', '.css', '.py', '.rb', '.go', '.rs', '.php', '.sql', '.json', '.yaml', '.yml', '.md'];
    return codeExtensions.some(ext => file.name.toLowerCase().endsWith(ext)) || 
           file.type.includes('javascript') || 
           file.type.includes('typescript') || 
           file.type.includes('json') || 
           file.type.includes('html') || 
           file.type.includes('css');
  }, [file.name, file.type]);

  const isText = textContent !== null;

  const getLanguage = () => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'js' || ext === 'jsx') return 'javascript';
    if (ext === 'ts' || ext === 'tsx') return 'typescript';
    if (ext === 'py') return 'python';
    if (ext === 'md') return 'markdown';
    return ext || 'text';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-slate-900/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-6xl h-full max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center p-2 flex-shrink-0">
              <FileIcon type={file.type} />
            </div>
            <div className="overflow-hidden">
              <h3 className="font-bold text-slate-900 truncate">{file.name}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold bg-slate-100 px-1.5 py-0.5 rounded">{file.type}</p>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[300px]">
                  {file.tags?.map(tag => (
                    <span key={tag} className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full font-medium flex items-center gap-1 flex-shrink-0">
                      {tag}
                      <button 
                        onClick={() => updateDoc(doc(db, 'files', file.id), { tags: arrayRemove(tag) })}
                        className="hover:text-red-500"
                      >
                        <XCircle className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                  {isAddingTag ? (
                    <form 
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (newTag.trim()) {
                          await updateDoc(doc(db, 'files', file.id), { tags: arrayUnion(newTag.trim()) });
                          setNewTag('');
                          setIsAddingTag(false);
                        }
                      }}
                      className="flex items-center"
                    >
                      <input 
                        autoFocus
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onBlur={() => !newTag && setIsAddingTag(false)}
                        placeholder="New tag..."
                        className="text-[10px] px-2 py-0.5 border border-blue-200 rounded-full outline-none w-20"
                      />
                    </form>
                  ) : (
                    <button 
                      onClick={() => setIsAddingTag(true)}
                      className="text-[10px] text-slate-400 hover:text-blue-600 flex items-center gap-1 px-1.5 py-0.5 border border-dashed border-slate-200 rounded-full transition-colors"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      Add Tag
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowTasks(!showTasks)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2",
                showTasks ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {showTasks ? 'Hide Tasks' : 'Show Tasks'}
            </button>
            <a 
              href={file.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
              title="Open in new tab"
            >
              <ExternalLink className="w-5 h-5" />
            </a>
            <a 
              href={file.url} 
              download={file.name}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
              title="Download"
            >
              <Download className="w-5 h-5" />
            </a>
            <div className="w-px h-6 bg-slate-200 mx-2" />
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-red-50 hover:text-red-500 rounded-lg text-slate-400 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          <div className={cn(
            "flex-1 bg-slate-50 overflow-auto flex items-center justify-center p-4 md:p-8 transition-all",
            showTasks ? "hidden md:flex" : "flex"
          )}>
            {loading ? (
              <div className="flex flex-col items-center gap-4">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
                />
                <p className="text-slate-500 font-medium">Loading preview...</p>
              </div>
            ) : isImage ? (
              <img 
                src={file.url} 
                alt={file.name} 
                referrerPolicy="no-referrer"
                loading="lazy"
                className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
              />
            ) : isVideo ? (
              <video 
                src={file.url} 
                controls 
                className="max-w-full max-h-full rounded-lg shadow-lg bg-black"
              />
            ) : isAudio ? (
              <div className="flex flex-col items-center gap-6 p-12 bg-white rounded-2xl shadow-lg border border-slate-100 w-full max-w-md">
                <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                  <Music className="w-12 h-12" />
                </div>
                <div className="text-center">
                  <h4 className="text-lg font-bold text-slate-900">{file.name}</h4>
                  <p className="text-sm text-slate-500 mt-1">Audio File</p>
                </div>
                <audio src={file.url} controls className="w-full" />
              </div>
            ) : isPDF ? (
              <iframe 
                src={`${file.url}#toolbar=0`} 
                className="w-full h-full rounded-lg border border-slate-200 bg-white shadow-lg"
                title={file.name}
              />
            ) : isOffice ? (
              <div className="w-full h-full flex flex-col gap-4">
                <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    {file.name.endsWith('.pptx') || file.name.endsWith('.ppt') ? (
                      <Presentation className="w-5 h-5 text-orange-500" />
                    ) : file.name.endsWith('.xlsx') || file.name.endsWith('.xls') ? (
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <FileTextIcon className="w-5 h-5 text-blue-600" />
                    )}
                    <span className="text-sm font-medium text-slate-700">Office Document Viewer</span>
                  </div>
                  <p className="text-[10px] text-slate-400">Powered by React Doc Viewer</p>
                </div>
                <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 bg-white shadow-lg">
                  <DocViewer 
                    documents={[{ uri: file.url }]} 
                    pluginRenderers={DocViewerRenderers}
                    style={{ height: '100%' }}
                    config={{
                      header: {
                        disableHeader: true,
                        disableFileName: true,
                      }
                    }}
                  />
                </div>
              </div>
            ) : isCode && isText ? (
              <div className="w-full h-full max-w-5xl rounded-xl overflow-hidden border border-slate-200 shadow-lg bg-[#1e1e1e]">
                <div className="bg-[#252526] px-4 py-2 border-b border-[#333] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f56]" />
                    <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                    <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
                    <span className="ml-2 text-[10px] text-slate-400 font-mono">{file.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono uppercase">{getLanguage()}</span>
                </div>
                <div className="h-[calc(100%-36px)] overflow-auto custom-scrollbar">
                  <SyntaxHighlighter 
                    language={getLanguage()} 
                    style={vscDarkPlus}
                    customStyle={{ margin: 0, padding: '20px', fontSize: '13px', background: 'transparent' }}
                    showLineNumbers
                  >
                    {textContent || ''}
                  </SyntaxHighlighter>
                </div>
              </div>
            ) : isText ? (
              <div className="w-full max-w-4xl bg-white p-8 rounded-xl shadow-lg border border-slate-200 font-mono text-sm text-slate-800 whitespace-pre-wrap">
                {textContent}
              </div>
            ) : isCAD ? (
              <div className="text-center p-12 bg-white rounded-2xl shadow-lg border border-slate-100 max-w-md">
                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6 p-5 text-blue-600">
                  <FileIcon type={file.type} />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-2">CAD File Preview</h4>
                <p className="text-slate-500 mb-8">This CAD file ({file.name}) requires specialized software for full viewing. You can download it to view in your local CAD application.</p>
                <div className="flex flex-col gap-3">
                  <a 
                    href={file.url} 
                    download={file.name}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                  >
                    <Download className="w-5 h-5" />
                    Download CAD File
                  </a>
                  <p className="text-[10px] text-slate-400">Supports: DWG, DXF, STEP, STL, OBJ</p>
                </div>
              </div>
            ) : (
              <div className="text-center p-12 bg-white rounded-2xl shadow-lg border border-slate-100 max-w-md">
                <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-6 p-5">
                  <FileIcon type={file.type} />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-2">Preview Not Available</h4>
                <p className="text-slate-500 mb-8">This file type cannot be previewed directly. Please download the file to view its content.</p>
                <a 
                  href={file.url} 
                  download={file.name}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                >
                  <Download className="w-5 h-5" />
                  Download File
                </a>
              </div>
            )}
          </div>

          {/* Task Sidebar */}
          <AnimatePresence>
            {showTasks && (
              <motion.div 
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                className="w-full md:w-80 border-l border-slate-100 bg-white p-6 overflow-y-auto"
              >
                <TaskList file={file} profile={profile} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
