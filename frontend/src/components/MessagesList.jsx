import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { HiOutlineSparkles } from 'react-icons/hi2';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import MessageBubble from './messageBubble';

const suggestedPrompts = [
  { icon: '💻', text: 'Write a Python function', description: 'Code generation' },
  { icon: '🔍', text: 'Search latest tech news', description: 'Web search' },
  { icon: '📊', text: 'Create a presentation', description: 'PPT generation' },
  { icon: '📄', text: 'Summarize a document', description: 'PDF analysis' },
];

const MessagesList = ({ isLoading = false, thinkingActivity, showImageGenerationSkeleton = false, userData, onPromptSelect, onArtifactSelect }) => {
  const { selectedConversation } = useSelector((state) => state.conversation);
  const { messages = [] } = useSelector((state) => state.message);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const activeActivity = thinkingActivity || 'Analyzing your request';
  const isGeneratingImage = showImageGenerationSkeleton
    || activeActivity.toLowerCase().includes('generating the image');

  return (
    <div className="flex min-h-full w-full flex-col">
      {messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12">
          <div className="relative mb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#19c37d]">
              <HiOutlineSparkles size={32} className="text-white" />
            </div>
          </div>
          <h3 className="mb-2 text-3xl font-semibold text-[#ececf1]">
            {selectedConversation ? 'Continue your conversation' : 'How can I help you today?'}
          </h3>
          <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt.text}
                type="button"
                onClick={() => onPromptSelect?.(prompt.text)}
                className="group flex flex-col gap-2 rounded-2xl border border-[#3f3f3f] bg-[#2f2f2f] px-4 py-4 text-left transition-all hover:bg-[#3f3f3f]"
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl">{prompt.icon}</span>
                  <span className="text-sm font-medium text-[#ececf1]">
                    {prompt.text}
                  </span>
                </span>
                <span className="pl-8 text-xs text-[#c5c5d2]">{prompt.description}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full">
          {messages.map((message, index) => (
            <MessageBubble
              key={message._id || message.id || `${message.createdAt || 'message'}-${index}`}
              role={message.role}
              content={message.content}
              userData={userData}
              images={message.images}
              attachments={message.attachments}
              artifacts={message.artifacts}
              animateTyping={message.animateTyping}
              onArtifactSelect={onArtifactSelect}
            />
          ))}
        </div>
      )}

      {isLoading && (
        <div className="w-full bg-[#212121] py-6">
          <div className="mx-auto max-w-3xl px-4">
            <div
              className="flex max-w-md items-center gap-3 rounded-xl border border-[#3f3f3f] bg-[#2a2a2a] px-4 py-3"
              role="status"
              aria-label={activeActivity}
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 flex-shrink-0 rounded-full bg-[#19c37d] motion-safe:animate-pulse"
                style={{ animationDuration: '2.5s' }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#ececf1]">{activeActivity}</p>
                <p className="mt-0.5 text-xs text-[#8e8ea0]">AgentX is working on your request</p>
                {isGeneratingImage && (
                  <div
                    aria-hidden="true"
                    className="mt-3 max-w-xs overflow-hidden rounded-xl border border-[#3f3f3f] bg-[#202421] p-1"
                  >
                    <Skeleton
                      height={192}
                      width="100%"
                      borderRadius="0.75rem"
                      baseColor="#26302b"
                      highlightColor="#37433c"
                      duration={1.6}
                    />
                    <div className="flex items-center gap-2 px-3 py-2">
                      <Skeleton circle width={6} height={6} baseColor="#26302b" highlightColor="#37433c" duration={1.6} />
                      <Skeleton width={88} height={11} baseColor="#26302b" highlightColor="#37433c" duration={1.6} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessagesList;
