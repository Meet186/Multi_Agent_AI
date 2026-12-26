import React, { useState, useRef, useEffect } from 'react';
import { RiSendPlane2Fill, RiAttachment2, RiMicLine, RiStopCircleLine } from 'react-icons/ri';
import { HiOutlineSparkles } from 'react-icons/hi2';
import { AiOutlineLoading3Quarters } from 'react-icons/ai';

const ChatArea = ({ messages = [], onSendMessage, isLoading = false }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input);
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#07080D]">
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          // Empty State
          <div className="flex h-full flex-col items-center justify-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 rounded-full bg-purple-500/20 blur-2xl" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-violet-500/20 via-purple-600/20 to-blue-600/20">
                <HiOutlineSparkles size={40} className="text-purple-400" />
              </div>
            </div>
            
            <h3 className="mb-2 text-2xl font-bold text-white">Start a Conversation</h3>
            <p className="mb-8 max-w-md text-center text-sm text-gray-400">
              Ask me anything! I can help with coding, search, presentations, PDFs, and more.
            </p>

            {/* Suggested Prompts */}
            <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { icon: '💻', text: 'Write a Python function' },
                { icon: '🔍', text: 'Search latest tech news' },
                { icon: '📊', text: 'Create a presentation' },
                { icon: '📄', text: 'Summarize a document' },
              ].map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => setInput(prompt.text)}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-gray-300 transition-all hover:border-purple-500/50 hover:bg-white/[0.06]"
                >
                  <span className="text-xl">{prompt.icon}</span>
                  <span className="group-hover:text-white">{prompt.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          // Messages
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-purple-600 to-blue-600">
                    <HiOutlineSparkles size={18} className="text-white" />
                  </div>
                )}
                
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                      : 'border border-white/10 bg-white/[0.04] text-gray-200'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <span className="text-sm">👤</span>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-4">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-purple-600 to-blue-600">
                  <HiOutlineSparkles size={18} className="text-white" />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <AiOutlineLoading3Quarters size={16} className="animate-spin text-purple-400" />
                  <span className="text-sm text-gray-400">Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-white/10 bg-[#0A0B10]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 focus-within:border-purple-500/50 focus-within:ring-1 focus-within:ring-purple-500/50">
              
              {/* Attachment Button */}
              <button
                type="button"
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Attach file"
              >
                <RiAttachment2 size={20} />
              </button>

              {/* Text Input */}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message AgentX..."
                rows={1}
                className="flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white placeholder-gray-500 outline-none"
                style={{ maxHeight: '200px' }}
              />

              {/* Voice Button */}
              <button
                type="button"
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Voice input"
              >
                <RiMicLine size={20} />
              </button>

              {/* Send Button */}
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white transition-all hover:shadow-lg hover:shadow-purple-500/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-none"
                aria-label="Send message"
              >
                {isLoading ? (
                  <RiStopCircleLine size={20} />
                ) : (
                  <RiSendPlane2Fill size={20} />
                )}
              </button>
            </div>

            {/* Footer Info */}
            <p className="mt-2 text-center text-xs text-gray-500">
              AgentX can make mistakes. Consider checking important information.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatArea;
