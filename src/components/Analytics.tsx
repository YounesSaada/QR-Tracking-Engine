import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, Store, MapPin } from 'lucide-react';
import type { QRCodeData, ScanLog } from '../App';

interface AnalyticsProps {
  qrCodes: QRCodeData[];
  scanLogs: ScanLog[];
}

export function Analytics({ qrCodes, scanLogs }: AnalyticsProps) {
  // Calculate stats by category
  const statsByCategory = {
    driver: { scans: 0, qrCodes: 0 },
    restaurant: { scans: 0, qrCodes: 0 },
  };

  qrCodes.forEach(qr => {
    statsByCategory[qr.category].qrCodes++;
    statsByCategory[qr.category].scans += qr.scans;
  });

  // Top performers
  const topPerformers = [...qrCodes]
    .sort((a, b) => b.scans - a.scans)
    .slice(0, 5);

  // Category breakdown for pie chart
  const categoryData = [
    { name: 'Driver', value: statsByCategory.driver.scans, color: '#10b981' },
    { name: 'Restaurant', value: statsByCategory.restaurant.scans, color: '#a855f7' },
  ].filter(item => item.value > 0);

  const totalScans = qrCodes.reduce((sum, qr) => sum + qr.scans, 0);

  // Geographic distribution
  const locationStats: Record<string, number> = {};
  scanLogs.forEach(log => {
    if (log.country && log.country !== 'Unknown') {
      locationStats[log.country] = (locationStats[log.country] || 0) + 1;
    }
  });

  const topLocations = Object.entries(locationStats)
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const stats = [
    {
      label: 'Total Scans',
      value: totalScans,
      icon: TrendingUp,
      color: 'bg-blue-500',
    },
    {
      label: 'Driver Scans',
      value: statsByCategory.driver.scans,
      icon: Users,
      color: 'bg-green-500',
    },
    {
      label: 'Restaurant Scans',
      value: statsByCategory.restaurant.scans,
      icon: Store,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-600">{stat.label}</span>
                <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="text-3xl text-gray-900">{stat.value}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-6">Top Performing QR Codes</h3>
          {topPerformers.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topPerformers}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                  tick={{ fontSize: 12 }}
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="scans" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-400">
              No data available
            </div>
          )}
        </div>

        {/* Category Distribution */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-6">Scans by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-400">
              No data available
            </div>
          )}
        </div>
      </div>

      {/* Geographic Distribution */}
      {topLocations.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              <h3 className="text-gray-900">Top Scan Locations</h3>
            </div>
            <p className="text-sm text-gray-600 mt-1">Geographic distribution of scans</p>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {topLocations.map((location, index) => {
                const percentage = totalScans > 0 ? (location.count / totalScans * 100).toFixed(1) : 0;
                return (
                  <div key={location.country}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-900">{index + 1}.</span>
                        <span className="text-gray-900">{location.country}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-600">{location.count} scans</span>
                        <span className="text-sm text-gray-600">({percentage}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all" 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Category Breakdown Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-gray-900">Category Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm text-gray-600">Category</th>
                <th className="px-6 py-3 text-left text-sm text-gray-600">QR Codes</th>
                <th className="px-6 py-3 text-left text-sm text-gray-600">Total Scans</th>
                <th className="px-6 py-3 text-left text-sm text-gray-600">Avg Scans</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full">
                    <Users className="w-4 h-4" />
                    Driver
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-900">{statsByCategory.driver.qrCodes}</td>
                <td className="px-6 py-4 text-gray-900">{statsByCategory.driver.scans}</td>
                <td className="px-6 py-4 text-gray-900">
                  {statsByCategory.driver.qrCodes > 0 
                    ? (statsByCategory.driver.scans / statsByCategory.driver.qrCodes).toFixed(1)
                    : '0'}
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full">
                    <Store className="w-4 h-4" />
                    Restaurant
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-900">{statsByCategory.restaurant.qrCodes}</td>
                <td className="px-6 py-4 text-gray-900">{statsByCategory.restaurant.scans}</td>
                <td className="px-6 py-4 text-gray-900">
                  {statsByCategory.restaurant.qrCodes > 0 
                    ? (statsByCategory.restaurant.scans / statsByCategory.restaurant.qrCodes).toFixed(1)
                    : '0'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}