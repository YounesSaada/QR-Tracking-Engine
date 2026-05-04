import { QRCodeSVG } from 'qrcode.react';
import { Trash2, Eye, MousePointerClick, Link2 } from 'lucide-react';
import type { QRCodeData } from '../App';
import { projectId } from '../utils/supabase/info';
import { toast } from 'sonner';

interface QRListProps {
  qrCodes: QRCodeData[];
  onDelete: (id: string) => void;
  onSimulateScan: (id: string) => void;
}

export function QRList({ qrCodes, onDelete, onSimulateScan }: QRListProps) {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'driver':
        return 'bg-green-100 text-green-800';
      case 'restaurant':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrackingUrl = (qrCode: QRCodeData) => {
    return `https://${projectId}.supabase.co/functions/v1/make-server-bc5db052/track/${qrCode.id}`;
  };

  const copyTrackingLink = async (qrCode: QRCodeData) => {
    const url = getTrackingUrl(qrCode);
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        toast.success('Tracking link copied to clipboard!');
      } else {
        // Fallback for environments where clipboard API is blocked
        copyToClipboardFallback(url);
      }
    } catch (error) {
      console.error('Failed to copy with clipboard API:', error);
      // Use fallback method
      copyToClipboardFallback(url);
    }
  };

  const copyToClipboardFallback = (text: string) => {
    try {
      // Create a temporary textarea element
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      textarea.style.top = '-999999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      
      // Try to copy using execCommand
      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);
      
      if (successful) {
        toast.success('Tracking link copied to clipboard!');
      } else {
        // Last resort - show the URL in a prompt
        showUrlPrompt(text);
      }
    } catch (error) {
      console.error('Fallback copy failed:', error);
      showUrlPrompt(text);
    }
  };

  const showUrlPrompt = (text: string) => {
    // Show URL in a prompt so user can manually copy
    toast.info('Copy this link manually:');
    setTimeout(() => {
      prompt('Copy this tracking link:', text);
    }, 100);
  };

  if (qrCodes.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <Eye className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <h3 className="text-gray-900 mb-2">No QR Codes Yet</h3>
        <p className="text-gray-600">Generate your first QR code to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-gray-900">All QR Codes ({qrCodes.length})</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {qrCodes.map((qr) => (
          <div key={qr.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            {/* QR Code */}
            <div className="bg-gray-50 p-4 rounded-lg mb-4 flex items-center justify-center">
              <QRCodeSVG value={getTrackingUrl(qr)} size={160} level="H" />
            </div>

            {/* Info */}
            <div className="space-y-3">
              <div>
                <h3 className="text-gray-900 mb-1">{qr.name}</h3>
                <p className="text-sm text-gray-600 truncate" title={qr.trackingUrl}>
                  Redirects to: {qr.trackingUrl}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs ${getCategoryColor(qr.category)}`}>
                  {qr.category.charAt(0).toUpperCase() + qr.category.slice(1)}
                </span>
                <span className="text-sm text-gray-600">{qr.categoryName}</span>
              </div>

              <div className="pt-3 border-t border-gray-200">
                <div className="text-sm text-gray-600">Total Scans</div>
                <div className="text-2xl text-gray-900">{qr.scans}</div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-3">
                <button
                  onClick={() => onSimulateScan(qr.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <MousePointerClick className="w-4 h-4" />
                  <span className="text-sm">Simulate Scan</span>
                </button>
                <button
                  onClick={() => copyTrackingLink(qr)}
                  className="px-4 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDelete(qr.id)}
                  className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}