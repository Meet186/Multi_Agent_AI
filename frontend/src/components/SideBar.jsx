import { useState } from 'react';
import { RiRobot2Line, RiAddLine, RiMessage3Line, RiSettings4Line, RiLogoutBoxLine } from 'react-icons/ri';
import { HiOutlineSparkles } from 'react-icons/hi2';

const SideBar = ({ conversations = [], activeConversationId, onNewChat, onSelectConversation, onLogout }) => {
  const [hoveredId, setHoveredId] = useState(null);

  return (
    <div className="flex h-full w-72 flex-col border-r border-white/10 bg-[#0A0B10]">
      
      {/* Header with Logo */}
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-5">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-purple-600 to-blue-600">
          <RiRobot2Line size={22} className="text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold bg-gradient-to-r from-violet-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
            AgentX
          </h2>
          <p className="text-xs text-gray-500">AI Workspace</p>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-purple-500/25 hover:scale-[1.02] active:scale-[0.98]"
        >
          <RiAddLine size={20} />
          New Chat
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Recent
        </div>
        
        {conversations.length === 0 ? (
          <div className="mt-8 text-center">
            <HiOutlineSparkles size={32} className="mx-auto mb-3 text-gray-600" />
            <p className="text-sm text-gray-500">No conversations yet</p>
            <p className="mt-1 text-xs text-gray-600">Start a new chat to begin</p>
          </div>
        ) : (
          <div className="space-y-1">
            {conversations.map((conv) => (
              <button
                key={conv._id}
                onClick={() => onSelectConversation(conv._id)}
                onMouseEnter={() => setHoveredId(conv._id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-all ${
                  activeConversationId === conv._id
                    ? 'bg-white/10 shadow-sm'
                    : 'hover:bg-white/5'
                }`}
              >
                <RiMessage3Line 
                  size={18} 
                  className={`flex-shrink-0 ${
                    activeConversationId === conv._id ? 'text-purple-400' : 'text-gray-500'
                  }`}
                />
                <div className="flex-1 overflow-hidden">
                  <p className={`truncate text-sm font-medium ${
                    activeConversationId === conv._id ? 'text-white' : 'text-gray-300'
                  }`}>
                    {conv.title || "New Chat"}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {new Date(conv.updatedAt || conv.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="border-t border-white/10 p-3">
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-400 transition-all hover:bg-white/5 hover:text-white">
          <RiSettings4Line size={20} />
          Settings
        </button>
        <button 
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-400 transition-all hover:bg-white/5 hover:text-red-400"
        >
          <RiLogoutBoxLine size={20} />
          Logout
        </button>
      </div>
    </div>
  );
};

export default SideBar;