import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Link as LinkIcon, QrCode } from 'lucide-react';
import type { QRCodeData } from '../App';
import { projectId } from '../utils/supabase/info';

interface QRGeneratorProps {
  onAdd: (qrCode: QRCodeData) => void;
}

export function QRGenerator({ onAdd }: QRGeneratorProps) {
  const [formData, setFormData] = useState({
    name: '',
    trackingUrl: '',
    category: 'driver' as 'driver' | 'restaurant',
    categoryName: '',
  });
  const [generatedQR, setGeneratedQR] = useState<QRCodeData | null>(null);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    
    const qrCode: QRCodeData = {
      id: Date.now().toString(),
      name: formData.name,
      trackingUrl: formData.trackingUrl,
      category: formData.category,
      categoryName: formData.categoryName,
      scans: 0,
      createdAt: new Date().toISOString(),
    };

    onAdd(qrCode);
    setGeneratedQR(qrCode);
  };

  // Generate the tracking URL that will be embedded in the QR code
  const getTrackingUrl = (qrCode: QRCodeData) => {
    return `https://${projectId}.supabase.co/functions/v1/make-server-bc5db052/track/${qrCode.id}`;
  };

  const handleDownload = () => {
    if (!generatedQR) return;
    
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `${generatedQR.name.replace(/\s+/g, '-')}-qr-code.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const handleReset = () => {
    setFormData({
      name: '',
      trackingUrl: '',
      category: 'driver',
      categoryName: '',
    });
    setGeneratedQR(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-gray-900 mb-6">Generate New QR Code</h2>
        
        <form onSubmit={handleGenerate} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm text-gray-700 mb-2">
              Campaign Name
            </label>
            <input
              type="text"
              id="name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Summer Campaign Menu"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label htmlFor="trackingUrl" className="block text-sm text-gray-700 mb-2">
              Tracking URL
            </label>
            <div className="relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="url"
                id="trackingUrl"
                required
                value={formData.trackingUrl}
                onChange={(e) => setFormData({ ...formData, trackingUrl: e.target.value })}
                placeholder="https://example.com/track/..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category" className="block text-sm text-gray-700 mb-2">
              Category Type
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            >
              <option value="driver">Driver</option>
              <option value="restaurant">Restaurant</option>
            </select>
          </div>

          <div>
            <label htmlFor="categoryName" className="block text-sm text-gray-700 mb-2">
              {formData.category.charAt(0).toUpperCase() + formData.category.slice(1)} Name
            </label>
            <input
              type="text"
              id="categoryName"
              required
              value={formData.categoryName}
              onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
              placeholder={`e.g., ${
                formData.category === 'driver' ? 'John Smith' : 'Downtown Bistro'
              }`}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Generate QR Code
            </button>
            {generatedQR && (
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* QR Code Preview */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-gray-900 mb-6">QR Code Preview</h2>
        
        {generatedQR ? (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
              <QRCodeSVG
                id="qr-code-svg"
                value={getTrackingUrl(generatedQR)}
                size={256}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="space-y-3">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Name</div>
                <div className="text-gray-900">{generatedQR.name}</div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Category</div>
                <div className="text-gray-900">
                  {generatedQR.category.charAt(0).toUpperCase() + generatedQR.category.slice(1)}: {generatedQR.categoryName}
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Final Destination</div>
                <div className="text-gray-900 text-sm break-all">{generatedQR.trackingUrl}</div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-sm text-blue-600 mb-1">QR Code Links To</div>
                <div className="text-blue-900 text-xs break-all font-mono">{getTrackingUrl(generatedQR)}</div>
                <div className="text-xs text-blue-600 mt-2">
                  This URL tracks device info, then redirects to your final destination
                </div>
              </div>
            </div>

            <button
              onClick={handleDownload}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              Download QR Code
            </button>
          </div>
        ) : (
          <div className="h-96 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-lg">
            <div className="text-center">
              <QrCode className="w-16 h-16 mx-auto mb-3 opacity-20" />
              <p>Fill out the form to generate a QR code</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
