import { Calendar, User, Store, FileText, Monitor, Smartphone, Tablet, MapPin } from 'lucide-react';
import type { ScanLog } from '../App';

interface ScanLogsProps {
  logs: ScanLog[];
}

export function ScanLogs({ logs }: ScanLogsProps) {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'driver':
        return User;
      case 'restaurant':
        return Store;
      default:
        return FileText;
    }
  };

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

  const getDeviceIcon = (deviceType?: string) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile':
        return Smartphone;
      case 'tablet':
        return Tablet;
      case 'desktop':
      default:
        return Monitor;
    }
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true,
    }).format(date);
  };

  const formatLocation = (log: ScanLog) => {
    const parts = [];
    if (log.city && log.city !== 'Unknown') parts.push(log.city);
    if (log.region && log.region !== 'Unknown') parts.push(log.region);
    if (log.country && log.country !== 'Unknown') parts.push(log.country);
    return parts.length > 0 ? parts.join(', ') : 'Unknown';
  };

  if (logs.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <h3 className="text-gray-900 mb-2">No Scan Logs Yet</h3>
        <p className="text-gray-600">Scan logs will appear here when QR codes are scanned</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-gray-900">Scan Logs ({logs.length})</h2>
        <p className="text-sm text-gray-600 mt-1">Real-time tracking of all QR code scans</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Timestamp</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">QR Code</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Category</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Name</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Location</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Device</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">Browser</th>
              <th className="px-6 py-3 text-left text-sm text-gray-600">OS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {logs.map((log) => {
              const Icon = getCategoryIcon(log.category);
              const DeviceIcon = getDeviceIcon(log.deviceType);
              return (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-900">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{formatDate(log.timestamp)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-900">{log.qrCodeName}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs ${getCategoryColor(log.category)}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {log.category.charAt(0).toUpperCase() + log.category.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-900">{log.categoryName}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{formatLocation(log)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <DeviceIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{log.deviceType || 'Unknown'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{log.browser || 'Unknown'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{log.os || 'Unknown'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}