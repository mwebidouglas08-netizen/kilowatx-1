'use client';
import { MessageCircle } from 'lucide-react';

const WHATSAPP_URL = 'https://chat.whatsapp.com/JVrrEvCHCSG1cWlg7VX7Fd?s=cl&p=a&mlu=4&ilr=4';

export function WhatsAppWidget() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join KilowattX WhatsApp Community"
      className="fixed bottom-6 right-6 z-50 bg-green-500 hover:bg-green-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-green-500/30 transition-all duration-300 hover:scale-110"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
