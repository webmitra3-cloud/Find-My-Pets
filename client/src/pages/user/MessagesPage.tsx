import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/apiClient';
import { getSocket } from '../../lib/socket';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const appendUniqueMessage = (messages: any[], nextMessage: any) => {
  if (!nextMessage?._id) return messages;
  if (messages.some((message) => message._id === nextMessage._id)) return messages;
  return [...messages, nextMessage];
};

const getConversationLabel = (conversation: any) => {
  if (conversation?.productId?.name) return `Product: ${conversation.productId.name}`;
  if (conversation?.listingId?.name) return `Listing: ${conversation.listingId.name}`;
  if (conversation?.orderId?.code) return `Order: ${conversation.orderId.code}`;
  return 'Direct chat';
};

const MessagesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConversation = searchParams.get('conversation');
  const [activeConversation, setActiveConversation] = useState<string | null>(initialConversation);
  const [messageText, setMessageText] = useState('');
  const [localMessages, setLocalMessages] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { user } = useAuth();

  const conversationsQuery = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await apiClient.get('/chat/conversations');
      return res.data.conversations;
    }
  });

  const searchQuery = useQuery({
    queryKey: ['user-search', searchTerm],
    enabled: Boolean(searchTerm.trim()),
    queryFn: async () => {
      const res = await apiClient.get(`/users/search?q=${encodeURIComponent(searchTerm)}`);
      return res.data.users;
    }
  });

  const messagesQuery = useQuery({
    queryKey: ['messages', activeConversation],
    enabled: Boolean(activeConversation),
    queryFn: async () => {
      const res = await apiClient.get(`/chat/messages/${activeConversation}`);
      return res.data.messages;
    }
  });

  useEffect(() => {
    if (messagesQuery.data) {
      setLocalMessages(messagesQuery.data);
    }
  }, [messagesQuery.data]);

  useEffect(() => {
    if (!initialConversation) return;
    setActiveConversation(initialConversation);
  }, [initialConversation]);

  useEffect(() => {
    if (!activeConversation) return;
    const socket = getSocket();
    socket.emit('chat:join', activeConversation);
    socket.on('message:new', (payload: any) => {
      setLocalMessages((prev) => appendUniqueMessage(prev, payload.message));
    });
    return () => {
      socket.off('message:new');
    };
  }, [activeConversation]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!activeConversation) throw new Error('Select a conversation');
      const res = await apiClient.post('/chat/messages', { conversationId: activeConversation, text: messageText });
      return res.data.message;
    },
    onSuccess: (message) => {
      setMessageText('');
      setLocalMessages((prev) => appendUniqueMessage(prev, message));
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Message failed');
    }
  });

  const newConversationMutation = useMutation({
    mutationFn: async (participantId: string) => {
      const res = await apiClient.post('/chat/conversations', { participantId });
      return res.data.conversation;
    },
    onSuccess: (conversation) => {
      toast.success('Conversation created');
      conversationsQuery.refetch();
      setActiveConversation(conversation._id);
      setSearchParams({ conversation: conversation._id });
      setSearchTerm('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create conversation')
  });

  const selectedConversation = useMemo(() => {
    return (conversationsQuery.data ?? []).find((conversation: any) => conversation._id === activeConversation);
  }, [conversationsQuery.data, activeConversation]);

  const selectConversation = (conversationId: string) => {
    setActiveConversation(conversationId);
    setSearchParams({ conversation: conversationId });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <h2 className="text-xl font-semibold">Conversations</h2>
        <div className="mt-4 space-y-2">
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search users to start chat..."
          />
          {searchQuery.data?.length > 0 && (
            <div className="rounded-2xl border border-black/5 bg-white/60 p-2 text-sm dark:border-white/10 dark:bg-white/5">
              {searchQuery.data.map((result: any) => (
                <button
                  key={result._id}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 hover:bg-black/5 dark:hover:bg-white/10"
                  onClick={() => newConversationMutation.mutate(result._id)}
                >
                  <span>
                    {result.name} ({result.email})
                  </span>
                  <span className="text-xs uppercase tracking-[0.25em] text-primary">Start</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-4 space-y-2">
          {(conversationsQuery.data ?? []).map((conversation: any) => {
            const partner =
              conversation.participants?.find((participant: any) => participant._id !== user?.id) ??
              conversation.participants?.[0];
            return (
              <button
                key={conversation._id}
                onClick={() => selectConversation(conversation._id)}
                className={`w-full rounded-2xl px-4 py-3 text-left transition ${
                  activeConversation === conversation._id
                    ? 'bg-primary text-black'
                    : 'border border-black/5 hover:border-black/20 dark:border-white/10'
                }`}
              >
                <p className="font-semibold">{partner?.name || 'Conversation'}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.22em] text-black/45 dark:text-white/50">
                  {getConversationLabel(conversation)}
                </p>
                <p className="mt-1 text-xs text-black/50 dark:text-white/50">
                  Last updated {conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleString() : 'now'}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <div className="border-b border-black/5 pb-4 dark:border-white/10">
          <h2 className="text-xl font-semibold">{selectedConversation ? 'Live Chat' : 'Select a conversation'}</h2>
          {selectedConversation && (
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">{getConversationLabel(selectedConversation)}</p>
          )}
        </div>
        <div className="mt-4 flex h-96 flex-col gap-3 overflow-y-auto rounded-2xl border border-black/5 p-4 dark:border-white/10">
          {localMessages.map((message) => {
            const senderId = typeof message.senderId === 'string' ? message.senderId : message.senderId?._id;
            const isOwn = senderId === user?.id;
            return (
              <div
                key={message._id}
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                  isOwn
                    ? 'ml-auto bg-primary text-black'
                    : 'bg-black/5 text-black dark:bg-white/10 dark:text-white'
                }`}
              >
                <p className="text-[11px] uppercase tracking-[0.25em] opacity-60">
                  {isOwn ? 'You' : message.senderId?.name || 'User'}
                </p>
                <p className="mt-1">{message.text}</p>
              </div>
            );
          })}
        </div>
        {selectedConversation && (
          <div className="mt-4 flex gap-3">
            <Input value={messageText} onChange={(e) => setMessageText(e.target.value)} placeholder="Message..." />
            <Button onClick={() => sendMutation.mutate()} disabled={!messageText.trim()}>
              Send
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
