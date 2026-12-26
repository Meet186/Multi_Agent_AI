import React, { useState } from 'react';
import { RiCloseLine, RiCodeSSlashLine, RiFileTextLine, RiImageLine, RiPresentationLine, RiDownloadLine, RiFileCopyLine } from 'react-icons/ri';
import { HiOutlineSparkles } from 'react-icons/hi2';

const Artifact = ({ artifact, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (artifact?.content) {
      navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'code':
        return <RiCodeSSlashLine size={20} />;
      case 'document':
        return <RiFileTextLine size={20} />;
      case 'image':
        return <RiImageLine size={20} />;
      case 'presentation':
        return <RiPresentationLine size={20} />;
      default:
        return <HiOutlineSparkles size={20} />;
    }
  };

  if (!artifact) {
    return (
      <div className="flex h-full w-96 flex-col border-l border-white/10 bg-[#0A0B10]">
        <div className="flex h-full flex-col items-center justify-center p-6">
          <div className="relative mb-4">
            <div className="absolute inset-0 rounded-full bg-blue-500/20 blur-xl" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-blue-600/10">
              <HiOutlineSparkles size={32} className="text-blue-400" />
            </div>
          </div>
          <h3 className="mb-2 text-lg font-semibold text-white">No Artifact</h3>
          <p className="text-center text-sm text-gray-500">
            Generated content will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-96 flex-col border-l border-white/10 bg-[#0A0B10]">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600/20 to-purple-600/20 text-blue-400">
            {getIcon(artifact.type)}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              {artifact.title || 'Generated Content'}
            </h3>
            <p className="text-xs text-gray-500 capitalize">{artifact.type}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Close artifact"
        >
          <RiCloseLine size={20} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {artifact.type === 'code' ? (
          <div className="rounded-xl border border-white/10 bg-black/40 p-4">
            <pre className="overflow-x-auto text-xs text-gray-300">
              <code>{artifact.content}</code>
            </pre>
          </div>
        ) : artifact.type === 'image' ? (
          <div className="overflow-hidden rounded-xl border border-white/10">
            <img
              src={artifact.content}
              alt={artifact.title}
              className="h-auto w-full object-contain"
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                {artifact.content}
              </p>
            </div>

            {artifact.metadata && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Metadata
                </p>
                <div className="space-y-1 text-xs text-gray-400">
                  {Object.entries(artifact.metadata).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-500">{key}:</span>
                      <span className="text-gray-300">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-white/10 p-3">
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-white transition-all hover:bg-white/[0.06]"
          >
            <RiFileCopyLine size={18} />
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:shadow-purple-500/25"
          >
            <RiDownloadLine size={18} />
            Download
          </button>
        </div>
      </div>
    </div>
  );
};

export default Artifact;
