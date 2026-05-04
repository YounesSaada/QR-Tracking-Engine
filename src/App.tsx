import { useState, useEffect } from 'react';
import { QRGenerator } from './components/QRGenerator';
import { QRList } from './components/QRList';
import { ScanLogs } from './components/ScanLogs';
import { Analytics } from './components/Analytics';
import { QrCode, BarChart3, List, Plus } from 'lucide-react';
import { api } from './utils/api';
import { parseUserAgent } from './utils/deviceParser';
import { Toaster } from 'sonner';

export type QRCodeData = {
  id: string;
  name: string;
  trackingUrl: string;
  category: 'driver' | 'restaurant';
  categoryName: string;
  scans: number;
  createdAt: string;
};

export type ScanLog = {
  id: string;
  qrCodeId: string;
  qrCodeName: string;
  category: 'driver' | 'restaurant';
  categoryName: string;
  timestamp: string;
  userAgent?: string;
  deviceType?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  region?: string;
};

function App() {
  const [activeTab, setActiveTab] = useState<'generator' | 'qr-list' | 'analytics' | 'logs'>('generator');
  const [qrCodes, setQrCodes] = useState<QRCodeData[]>([]);
  const [scanLogs, setScanLogs] = useState<ScanLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Load data from Supabase on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [qrCodesResult, scanLogsResult] = await Promise.all([
        api.getQRCodes(),
        api.getScanLogs(),
      ]);
      setQrCodes(qrCodesResult.qrCodes);
      setScanLogs(scanLogsResult.logs);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const addQRCode = async (qrCode: QRCodeData) => {
    try {
      await api.createQRCode(qrCode);
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Error adding QR code:', error);
      alert('Failed to create QR code. Please try again.');
    }
  };

  const deleteQRCode = async (id: string) => {
    try {
      await api.deleteQRCode(id);
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Error deleting QR code:', error);
      alert('Failed to delete QR code. Please try again.');
    }
  };

  const simulateScan = async (qrCodeId: string) => {
    try {
      const userAgent = navigator.userAgent;
      const deviceInfo = parseUserAgent(userAgent);
      
      await api.recordScan(qrCodeId, userAgent, deviceInfo.deviceType, deviceInfo.browser, deviceInfo.os);
      await loadData(); // Refresh data
      
      // Open the tracking URL in a new tab
      const qrCode = qrCodes.find(qr => qr.id === qrCodeId);
      if (qrCode?.trackingUrl) {
        window.open(qrCode.trackingUrl, '_blank');
      }
    } catch (error) {
      console.error('Error recording scan:', error);
      alert('Failed to record scan. Please try again.');
    }
  };

  const tabs = [
    { id: 'generator' as const, label: 'Generate QR', icon: Plus },
    { id: 'qr-list' as const, label: 'QR Codes', icon: QrCode },
    { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
    { id: 'logs' as const, label: 'Scan Logs', icon: List },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-center" richColors />
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-gray-900">QR Tracking Engine</h1>
              <p className="text-gray-600 text-sm">Generate, track, and analyze QR code scans</p>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-8">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-4 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-600">Loading...</div>
          </div>
        ) : (
          <>
            {activeTab === 'generator' && <QRGenerator onAdd={addQRCode} />}
            {activeTab === 'qr-list' && (
              <QRList 
                qrCodes={qrCodes} 
                onDelete={deleteQRCode}
                onSimulateScan={simulateScan}
              />
            )}
            {activeTab === 'analytics' && (
              <Analytics qrCodes={qrCodes} scanLogs={scanLogs} />
            )}
            {activeTab === 'logs' && <ScanLogs logs={scanLogs} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;