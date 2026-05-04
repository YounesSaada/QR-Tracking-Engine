import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import * as kv from './kv_store.tsx';

const app = new Hono();

// Middleware - Allow all origins for public tracking endpoint
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));
app.use('*', logger(console.log));

// Helper function to parse user agent
function parseUserAgent(userAgent: string) {
  const ua = userAgent.toLowerCase();

  // Detect device type
  let deviceType = 'Desktop';
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(userAgent)) {
    deviceType = 'Tablet';
  } else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(userAgent)) {
    deviceType = 'Mobile';
  }

  // Detect browser
  let browser = 'Unknown';
  if (ua.includes('edg/')) {
    browser = 'Edge';
  } else if (ua.includes('chrome/') && !ua.includes('edg/')) {
    browser = 'Chrome';
  } else if (ua.includes('safari/') && !ua.includes('chrome/')) {
    browser = 'Safari';
  } else if (ua.includes('firefox/')) {
    browser = 'Firefox';
  } else if (ua.includes('opera/') || ua.includes('opr/')) {
    browser = 'Opera';
  } else if (ua.includes('trident/')) {
    browser = 'Internet Explorer';
  }

  // Detect OS
  let os = 'Unknown';
  if (ua.includes('windows')) {
    os = 'Windows';
  } else if (ua.includes('mac os x')) {
    os = 'macOS';
  } else if (ua.includes('iphone') || ua.includes('ipad')) {
    os = 'iOS';
  } else if (ua.includes('android')) {
    os = 'Android';
  } else if (ua.includes('linux')) {
    os = 'Linux';
  } else if (ua.includes('cros')) {
    os = 'Chrome OS';
  }

  return { deviceType, browser, os };
}

// Helper function to create a simple hash
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// Helper function to get geolocation from IP
async function getGeolocation(ip: string) {
  try {
    // Clean up IP address - x-forwarded-for can have multiple IPs separated by commas
    // Format: "client-ip, proxy1-ip, proxy2-ip" - we want the first one
    const cleanIp = ip.split(',')[0].trim();
    
    console.log('Original IP:', ip);
    console.log('Clean IP:', cleanIp);
    
    // Skip geolocation for unknown or local IPs
    if (!cleanIp || cleanIp === 'unknown' || cleanIp.startsWith('127.') || cleanIp.startsWith('192.168.') || cleanIp.startsWith('10.') || cleanIp.startsWith('172.')) {
      console.log('Skipping geolocation for local/unknown IP:', cleanIp);
      return { country: 'Unknown', city: 'Unknown', region: 'Unknown' };
    }

    // Use ipapi.co free API (no key required, 1000 requests/day limit)
    console.log('Fetching geolocation from ipapi.co for IP:', cleanIp);
    const response = await fetch(`https://ipapi.co/${cleanIp}/json/`, {
      headers: {
        'User-Agent': 'QR-Tracking-Engine/1.0'
      }
    });
    
    console.log('Geolocation API response status:', response.status);
    
    if (!response.ok) {
      console.log('Geolocation API error - status:', response.status);
      const errorText = await response.text();
      console.log('Geolocation API error response:', errorText);
      return { country: 'Unknown', city: 'Unknown', region: 'Unknown' };
    }

    const data = await response.json();
    console.log('Geolocation API response:', JSON.stringify(data));
    
    return {
      country: data.country_name || 'Unknown',
      city: data.city || 'Unknown',
      region: data.region || 'Unknown',
    };
  } catch (error) {
    console.log('Error fetching geolocation:', error);
    return { country: 'Unknown', city: 'Unknown', region: 'Unknown' };
  }
}

// QR Code Tracking Redirect - PUBLIC ENDPOINT (No Auth Required)
app.get('/make-server-bc5db052/track/:qrCodeId', async (c) => {
  try {
    const qrCodeId = c.req.param('qrCodeId');
    
    console.log('=== NEW TRACKING REQUEST ===');
    console.log('Tracking scan for QR Code:', qrCodeId);
    
    // Get QR code
    const qrCode = await kv.get(`qr:${qrCodeId}`);
    
    if (!qrCode) {
      console.log('QR Code not found:', qrCodeId);
      return c.html('<h1>QR Code not found</h1>', 404);
    }

    // Get device info from headers
    const userAgent = c.req.header('user-agent') || 'Unknown';
    const ipAddress = c.req.header('x-forwarded-for') || c.req.header('x-real-ip') || 'unknown';
    console.log('User Agent:', userAgent);
    console.log('IP Address:', ipAddress);
    const deviceInfo = parseUserAgent(userAgent);
    console.log('Detected Device:', deviceInfo.deviceType, deviceInfo.browser, deviceInfo.os);

    // Create deterministic scan ID to prevent duplicates
    // Round timestamp to nearest 10 seconds to catch QR scanner + browser redirects
    // DON'T use IP address because it can change between requests from the same device
    const roundedTime = Math.floor(Date.now() / 10000) * 10000;
    const scanId = `${qrCodeId}-${roundedTime}`;
    
    console.log('Generated Scan ID:', scanId);
    console.log('Rounded Time:', new Date(roundedTime).toISOString());
    
    // Check if this exact scan already exists
    const existingScan = await kv.get(`scan:${scanId}`);
    
    if (existingScan) {
      console.log('🔴 DUPLICATE SCAN DETECTED - Scan ID already exists!');
      console.log('Existing scan device:', existingScan.deviceType);
      console.log('Current request device:', deviceInfo.deviceType);
      console.log('Redirecting without logging...');
      return c.redirect(qrCode.trackingUrl, 302);
    }

    console.log('✅ NEW SCAN - Logging...');

    // Get geolocation from IP
    const location = await getGeolocation(ipAddress);
    console.log('Location:', location.city, location.region, location.country);

    // Create scan log with deterministic ID
    const scanLog = {
      id: scanId,
      qrCodeId: qrCode.id,
      qrCodeName: qrCode.name,
      category: qrCode.category,
      categoryName: qrCode.categoryName,
      timestamp: new Date().toISOString(),
      userAgent: userAgent,
      deviceType: deviceInfo.deviceType,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      ipAddress: ipAddress,
      country: location.country,
      city: location.city,
      region: location.region,
    };

    // Save scan log first
    await kv.set(`scan:${scanId}`, scanLog);

    // Then increment scan count
    qrCode.scans = (qrCode.scans || 0) + 1;
    await kv.set(`qr:${qrCodeId}`, qrCode);

    console.log('Scan logged successfully, redirecting to:', qrCode.trackingUrl);
    console.log('=== END TRACKING REQUEST ===');

    // Redirect to the actual tracking URL
    return c.redirect(qrCode.trackingUrl, 302);
  } catch (error) {
    console.log('Error tracking QR scan:', error);
    return c.html(`<h1>Error processing QR code</h1><p>${error}</p>`, 500);
  }
});

// QR Code routes
app.post('/make-server-bc5db052/qr-codes', async (c) => {
  try {
    const body = await c.req.json();
    const { id, name, trackingUrl, category, categoryName } = body;

    if (!id || !name || !trackingUrl || !category || !categoryName) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const qrCode = {
      id,
      name,
      trackingUrl,
      category,
      categoryName,
      scans: 0,
      createdAt: new Date().toISOString(),
    };

    await kv.set(`qr:${id}`, qrCode);
    
    return c.json({ success: true, qrCode });
  } catch (error) {
    console.log('Error creating QR code:', error);
    return c.json({ error: 'Failed to create QR code', details: String(error) }, 500);
  }
});

app.get('/make-server-bc5db052/qr-codes', async (c) => {
  try {
    const qrCodes = await kv.getByPrefix('qr:');
    return c.json({ success: true, qrCodes });
  } catch (error) {
    console.log('Error fetching QR codes:', error);
    return c.json({ error: 'Failed to fetch QR codes', details: String(error) }, 500);
  }
});

app.delete('/make-server-bc5db052/qr-codes/:id', async (c) => {
  try {
    const id = c.req.param('id');
    await kv.del(`qr:${id}`);
    
    // Also delete related scan logs
    const logs = await kv.getByPrefix('scan:');
    const logsToDelete = logs.filter((log: any) => log.qrCodeId === id);
    
    for (const log of logsToDelete) {
      await kv.del(`scan:${log.id}`);
    }
    
    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting QR code:', error);
    return c.json({ error: 'Failed to delete QR code', details: String(error) }, 500);
  }
});

// Scan routes
app.post('/make-server-bc5db052/scans', async (c) => {
  try {
    const body = await c.req.json();
    const { qrCodeId, userAgent, deviceType, browser, os } = body;

    if (!qrCodeId) {
      return c.json({ error: 'Missing qrCodeId' }, 400);
    }

    // Get QR code
    const qrCode = await kv.get(`qr:${qrCodeId}`);
    
    if (!qrCode) {
      return c.json({ error: 'QR code not found' }, 404);
    }

    // Increment scan count
    qrCode.scans = (qrCode.scans || 0) + 1;
    await kv.set(`qr:${qrCodeId}`, qrCode);

    // Create scan log
    const scanLog = {
      id: Date.now().toString(),
      qrCodeId: qrCode.id,
      qrCodeName: qrCode.name,
      category: qrCode.category,
      categoryName: qrCode.categoryName,
      timestamp: new Date().toISOString(),
      userAgent: userAgent || 'Unknown',
      deviceType: deviceType || 'Unknown',
      browser: browser || 'Unknown',
      os: os || 'Unknown',
    };

    await kv.set(`scan:${scanLog.id}`, scanLog);

    return c.json({ success: true, qrCode, scanLog });
  } catch (error) {
    console.log('Error recording scan:', error);
    return c.json({ error: 'Failed to record scan', details: String(error) }, 500);
  }
});

app.get('/make-server-bc5db052/scans', async (c) => {
  try {
    const logs = await kv.getByPrefix('scan:');
    // Sort by timestamp descending (newest first)
    const sortedLogs = logs.sort((a: any, b: any) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    return c.json({ success: true, logs: sortedLogs });
  } catch (error) {
    console.log('Error fetching scan logs:', error);
    return c.json({ error: 'Failed to fetch scan logs', details: String(error) }, 500);
  }
});

// Health check
app.get('/make-server-bc5db052/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

Deno.serve(app.fetch);