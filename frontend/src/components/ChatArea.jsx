import { useEffect, useState, useRef } from 'react';
import { RiSendPlane2Fill, RiAttachment2, RiMicLine, RiStopCircleLine, RiImageAddLine, RiCloseLine, RiGlobalLine, RiFilePdf2Line, RiFilePpt2Line } from 'react-icons/ri';
import { 
  HiOutlineSparkles, 
  HiOutlineChatBubbleLeftRight, 
  HiOutlineCodeBracket,
  HiOutlineDocumentText, 
  HiOutlinePresentationChartBar, 
  HiOutlinePhoto 
} from 'react-icons/hi2';
import MessagesList from './MessagesList';

const agents = [
  { id: 'auto', name: 'Auto', icon: HiOutlineSparkles, color: '#19c37d', description: 'Smart mode' },
  { id: 'chat', name: 'Chat', icon: HiOutlineChatBubbleLeftRight, color: '#3b82f6', description: 'General chat' },
  { id: 'search', name: 'Search', icon: RiGlobalLine, color: '#06b6d4', description: 'Web search and image results' },
  { id: 'coding', name: 'Code', icon: HiOutlineCodeBracket, color: '#8b5cf6', description: 'Coding assistant' },
  { id: 'pdf', name: 'PDF', icon: HiOutlineDocumentText, color: '#ef4444', description: 'PDF analysis' },
  { id: 'pdfRag', name: 'PDF Chat', icon: HiOutlineDocumentText, color: '#f97316', description: 'Ask questions about uploaded PDFs' },
  { id: 'ppt', name: 'PPT', icon: HiOutlinePresentationChartBar, color: '#f59e0b', description: 'Presentations' },
  { id: 'vision', name: 'Image', icon: HiOutlinePhoto, color: '#ec4899', description: 'Image generation' },
];

const ChatArea = ({ onSendMessage, isLoading = false, thinkingActivity, showImageGenerationSkeleton, userData, onArtifactSelect }) => {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('auto');
  const [selectedImages, setSelectedImages] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!textareaRef.current) return;

    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
  }, [input]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    // Clean up image preview URLs
    imagePreviewUrls.forEach(url => URL.revokeObjectURL(url));
  }, [imagePreviewUrls]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const message = input.trim();
    const images = selectedImages;
    const file = selectedFile;

    if ((message || images.length > 0 || file) && !isLoading) {
      setInput('');
      setSelectedImages([]);
      setImagePreviewUrls([]);
      setSelectedFile(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      await onSendMessage(message, images, selectedAgent, file);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  const handleInputChange = (event) => {
    setInput(event.target.value);
  };

  const handleFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleImageUpload = () => {
    imageInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'ppt', 'pptx'].includes(extension)) {
      alert('Only PDF and PowerPoint files are supported.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('Files must be 20MB or smaller.');
      return;
    }

    setSelectedImages([]);
    imagePreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    setImagePreviewUrls([]);
    setSelectedFile(file);
    setSelectedAgent(extension === 'pdf' ? 'pdfRag' : 'auto');
  };

  const handleImageChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    // Validate images
    const validImages = files.filter(file => {
      const isImage = file.type.startsWith('image/');
      const isUnder10MB = file.size <= 10 * 1024 * 1024; // 10MB limit
      
      if (!isImage) {
        alert(`${file.name} is not an image file.`);
        return false;
      }
      if (!isUnder10MB) {
        alert(`${file.name} is larger than 10MB.`);
        return false;
      }
      return true;
    });

    if (validImages.length === 0) return;
    setSelectedFile(null);

    // Create preview URLs
    const newPreviewUrls = validImages.map(file => URL.createObjectURL(file));
    
    setSelectedImages(prev => [...prev, ...validImages]);
    setImagePreviewUrls(prev => [...prev, ...newPreviewUrls]);
    
    // Auto-switch to image agent if images are selected
    if (selectedAgent !== 'vision') {
      setSelectedAgent('vision');
    }

    // Reset file input
    event.target.value = '';
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(imagePreviewUrls[index]);
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleVoiceInput = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    setVoiceError('');
    const recognition = new SpeechRecognition();
    const startingText = input.trim();
    let finalTranscript = '';

    recognition.lang = navigator.language || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interimTranscript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interimTranscript += transcript;
        }
      }

      setInput([startingText, finalTranscript.trim(), interimTranscript.trim()]
        .filter(Boolean)
        .join(' '));
    };
    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        const errorMessage = event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Microphone access was blocked. Allow microphone access and try again.'
          : `Voice input failed (${event.error}). Please try again.`;
        setVoiceError(errorMessage);
      }
      setIsRecording(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsRecording(true);
    } catch (error) {
      setVoiceError(error.message || 'Could not start voice input.');
      setIsRecording(false);
    }
  };

  const selectedAgentData = agents.find(a => a.id === selectedAgent);

  return (
    <div className="flex h-full flex-col bg-[#212121]">
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <MessagesList
          isLoading={isLoading}
          thinkingActivity={thinkingActivity}
          showImageGenerationSkeleton={showImageGenerationSkeleton}
          userData={userData}
          onPromptSelect={setInput}
          onArtifactSelect={onArtifactSelect}
        />
      </div>

      <div className="border-t border-[#2f2f2f] bg-[#212121]">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <div className="mb-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8e8ea0]">Agent</span>
              <span className="h-1 w-1 rounded-full bg-[#565869]" />
              <span className="text-xs text-[#c5c5d2]">
                {selectedAgentData?.description || 'Choose how AgentX responds'}
              </span>
            </div>
            <div
              role="group"
              aria-label="Choose an agent"
              className="flex items-stretch gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-[#4a5568] scrollbar-track-transparent"
            >
              {agents.map((agent) => {
                const AgentIcon = agent.icon;
                const isSelected = selectedAgent === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgent(agent.id)}
                    aria-pressed={isSelected}
                    className={`group relative flex min-w-[5.25rem] flex-shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19c37d]/70 ${
                      isSelected
                        ? 'text-[#ececf1] shadow-lg shadow-black/20'
                        : 'border-[#3f3f3f] bg-[#262626] text-[#8e8ea0] hover:border-[#565869] hover:bg-[#2f2f2f] hover:text-[#ececf1]'
                    }`}
                    style={isSelected ? {
                      background: `linear-gradient(145deg, ${agent.color}20, #2a2a2a 75%)`,
                      borderColor: `${agent.color}75`,
                      boxShadow: `0 0 0 1px ${agent.color}20, 0 8px 20px rgba(0, 0, 0, 0.18)`,
                    } : undefined}
                    title={agent.description}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors"
                      style={{
                        color: isSelected ? agent.color : '#8e8ea0',
                        backgroundColor: isSelected ? `${agent.color}20` : '#323232',
                        borderColor: isSelected ? `${agent.color}40` : '#3f3f3f',
                      }}
                    >
                      <AgentIcon size={17} className="transition-transform group-hover:scale-110" />
                    </span>
                    <span className="text-xs font-semibold">{agent.name}</span>
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: agent.color }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Image Previews */}
          {selectedFile && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#3f3f3f] bg-[#2a2a2a] px-3 py-2 text-sm text-[#ececf1]">
              {selectedFile.name.toLowerCase().endsWith('.pdf')
                ? <RiFilePdf2Line size={18} className="text-[#ef4444]" />
                : <RiFilePpt2Line size={18} className="text-[#f97316]" />}
              <span className="min-w-0 flex-1 truncate">{selectedFile.name}</span>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="rounded p-1 text-[#8e8ea0] hover:bg-[#3f3f3f] hover:text-white"
                aria-label="Remove PDF"
              >
                <RiCloseLine size={16} />
              </button>
            </div>
          )}
          {imagePreviewUrls.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {imagePreviewUrls.map((url, index) => (
                <div key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Preview ${index + 1}`}
                    className="h-20 w-20 rounded-lg border border-[#3f3f3f] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label={`Remove image ${index + 1}`}
                  >
                    <RiCloseLine size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-end gap-2 rounded-2xl border border-[#3f3f3f] bg-[#2a2a2a] p-2 shadow-lg transition-all focus-within:border-[#565869] focus-within:shadow-xl">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="application/pdf,.pdf,.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              />
              
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageChange}
                className="hidden"
                accept="image/*"
                multiple
              />

              <button
                type="button"
                onClick={handleFileUpload}
                disabled={selectedImages.length > 0}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[#ececf1] transition-all hover:bg-[#3f3f3f]"
                aria-label="Attach file"
                title="Upload PDF or PowerPoint"
              >
                <RiAttachment2 size={18} />
              </button>

              <button
                type="button"
                onClick={handleImageUpload}
                disabled={Boolean(selectedFile)}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[#ececf1] transition-all hover:bg-[#3f3f3f]"
                aria-label="Upload image"
                title="Upload Image"
              >
                <RiImageAddLine size={18} />
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={
                  isRecording 
                    ? 'Listening... Speak now' 
                    : selectedImages.length > 0 
                    ? `Describe the image${selectedImages.length > 1 ? 's' : ''}...` 
                    : selectedFile
                    ? `Ask about ${selectedFile.name}`
                    : `Message AgentX (${selectedAgentData.name})`
                }
                aria-label="Message AgentX"
                rows={1}
                className="flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-[#ececf1] placeholder-[#6e6e80] outline-none"
                style={{ maxHeight: '200px' }}
              />

              <button
                type="button"
                onClick={handleVoiceInput}
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-all ${
                  isRecording
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'text-[#ececf1] hover:bg-[#3f3f3f]'
                }`}
                aria-label={isRecording ? 'Stop recording' : 'Voice input'}
                title={isRecording ? 'Stop recording' : 'Voice input'}
                aria-pressed={isRecording}
              >
                {isRecording ? <RiStopCircleLine size={18} /> : <RiMicLine size={18} />}
              </button>

              <button
                type="submit"
                disabled={(!input.trim() && selectedImages.length === 0 && !selectedFile) || isLoading}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#19c37d] text-white shadow-md transition-all hover:bg-[#17b071] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#19c37d]"
                aria-label="Send message"
              >
                {isLoading ? <RiStopCircleLine size={16} /> : <RiSendPlane2Fill size={16} />}
              </button>
            </div>

            {voiceError && (
              <p role="alert" className="mt-2 text-center text-xs text-red-300">
                {voiceError}
              </p>
            )}
            <p className="mt-2 text-center text-xs text-[#6e6e80]">
              {selectedImages.length > 0 && (
                <span className="text-[#ec4899]">
                  {selectedImages.length} image{selectedImages.length > 1 ? 's' : ''} selected • 
                </span>
              )}{' '}
              AgentX can make mistakes. Consider checking important information.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatArea;
