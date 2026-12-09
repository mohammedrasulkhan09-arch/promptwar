const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Demo data is deliberately labelled as simulated. Live GDACS and Open-Meteo
// feeds are fetched separately and are not treated as verified local dispatch data.
let incidents = [
    { id: 1, title: 'Flood response exercise', type: 'Flood', severity: 'Critical', state: 'Assam', district: 'Dibrugarh', location: 'Dibrugarh, Assam', lat: 27.4728, lon: 94.9120, people: 420, source: 'SIMULATED', status: 'Active' },
    { id: 2, title: 'Cyclone preparedness exercise', type: 'Cyclone', severity: 'High', state: 'Odisha', district: 'Puri', location: 'Puri, Odisha', lat: 19.8135, lon: 85.8312, people: 260, source: 'SIMULATED', status: 'Active' },
    { id: 3, title: 'Heavy rainfall exercise', type: 'Heavy Rain', severity: 'Moderate', state: 'Kerala', district: 'Ernakulam', location: 'Kochi, Kerala', lat: 9.9312, lon: 76.2673, people: 150, source: 'SIMULATED', status: 'Active' },
    { id: 4, title: 'Earthquake readiness exercise', type: 'Earthquake', severity: 'High', state: 'Uttarakhand', district: 'Dehradun', location: 'Dehradun, Uttarakhand', lat: 30.3165, lon: 78.0322, people: 190, source: 'SIMULATED', status: 'Active' },
    { id: 5, title: 'Heatwave relief exercise', type: 'Heatwave', severity: 'Moderate', state: 'Rajasthan', district: 'Jaipur', location: 'Jaipur, Rajasthan', lat: 26.9124, lon: 75.7873, people: 310, source: 'SIMULATED', status: 'Active' },
    { id: 6, title: 'Urban emergency exercise', type: 'Emergency', severity: 'Low', state: 'Telangana', district: 'Hyderabad', location: 'Hyderabad, Telangana', lat: 17.3850, lon: 78.4867, people: 80, source: 'SIMULATED', status: 'Active' }
];
let inventory = [
    { item: 'Drinking water', quantity: 5000, unit: 'litres' }, { item: 'Food packets', quantity: 2500, unit: 'packets' },
    { item: 'First-aid kits', quantity: 300, unit: 'kits' }, { item: 'Emergency blankets', quantity: 900, unit: 'units' }
];
let vehicles = [
    { id: 1, name: 'Relief Truck 01', capacity: 500, status: 'Available', lat: 17.385, lon: 78.4867 },
    { id: 2, name: 'Medical Van 02', capacity: 100, status: 'Available', lat: 19.076, lon: 72.8777 },
    { id: 3, name: 'Relief Van 03', capacity: 180, status: 'Available', lat: 28.6139, lon: 77.209 },
    { id: 4, name: 'Relief Truck 04', capacity: 650, status: 'On mission', lat: 26.9124, lon: 75.7873 }
];
let orders = [];

app.get('/api/dashboard', (req, res) => res.json({ incidents, inventory, vehicles, orders, stats: { active: incidents.filter(x => x.status === 'Active').length, vehicles: vehicles.filter(x => x.status === 'Available').length, orders: orders.length } }));
app.post('/api/incidents', (req, res) => {
    const { title, type, severity, state, district, location, lat, lon, people } = req.body;
    if (!title || !state || !location || !Number.isFinite(+lat) || !Number.isFinite(+lon) || !(+people > 0)) return res.status(400).json({ error: 'Complete all fields with valid coordinates and affected population.' });
    const item = { id: Date.now(), title, type: type || 'Emergency', severity: severity || 'Moderate', state, district: district || '', location, lat: +lat, lon: +lon, people: +people, source: 'USER-REPORTED', status: 'Active' };
    incidents.unshift(item); res.status(201).json(item);
});
app.post('/api/inventory', (req, res) => { const item = inventory.find(x => x.item === req.body.item); if (!item || !Number.isInteger(+req.body.quantity) || +req.body.quantity < 0) return res.status(400).json({ error: 'Invalid stock update' }); item.quantity = +req.body.quantity; res.json(item) });
app.post('/api/coordinate/:id', (req, res) => {
    const inc = incidents.find(x => x.id === +req.params.id); if (!inc) return res.status(404).json({ error: 'Incident not found' });
    const demand = { 'Drinking water': inc.people * 3, 'Food packets': inc.people, 'First-aid kits': Math.ceil(inc.people / 50) };
    const shortages = Object.entries(demand).filter(([k, v]) => (inventory.find(x => x.item === k)?.quantity || 0) < v).map(([item, required]) => ({ item, required, available: inventory.find(x => x.item === item)?.quantity || 0 }));
    const available = vehicles.filter(v => v.status === 'Available').sort((a, b) => a.capacity - b.capacity);
    let remaining = inc.people, assigned = []; for (const v of available) { assigned.push(v); remaining -= v.capacity; if (remaining <= 0) break; }
    const warnings = []; if (shortages.length) warnings.push('Inventory shortage detected; replenish before full allocation.'); if (remaining > 0) warnings.push('Available fleet capacity is insufficient.');
    const order = { id: orders.length + 1, incidentId: inc.id, incident: inc.title, priority: inc.severity, vehicle: remaining <= 0 ? assigned.map(x => x.name).join(', ') : 'Unassigned', status: 'Awaiting approval', createdAt: new Date().toISOString(), plan: { demand, shortages, assigned: assigned.map(x => x.name), warnings } }; orders.unshift(order);
    res.json({
        order, agents: [
            { name: 'Weather Intelligence Agent', result: 'Weather API is available for this incident location; check current conditions before dispatch.' },
            { name: 'Supply Intelligence Agent', result: `Estimated requirements: ${JSON.stringify(demand)}. Shortages: ${shortages.length}.` },
            { name: 'Fleet Coordination Agent', result: `Selected ${assigned.length} available vehicle(s). ${remaining <= 0 ? 'Capacity appears sufficient.' : 'Capacity is insufficient.'}` },
            { name: 'Route Intelligence Agent', result: 'Map location is plotted. Use live road routing and verify road closures before real-world use.' },
            { name: 'Relief Coordination Agent', result: 'Prepared a proposed relief order. Human approval is required.' }
        ], warnings, approvalRequired: true
    });
});
app.post('/api/orders/:id/status', (req, res) => { const o = orders.find(x => x.id === +req.params.id); const allowed = ['Approved', 'Dispatched', 'Delivered', 'Cancelled']; if (!o || !allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid order or status' }); o.status = req.body.status; res.json(o) });
app.get('/api/live/gdacs', async (req, res) => { try { const r = await fetch('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=FL,TC,EQ,VO&limit=100'); if (!r.ok) throw Error('GDACS returned ' + r.status); const data = await r.json(); res.json({ source: 'GDACS', retrievedAt: new Date().toISOString(), data }); } catch (e) { res.status(502).json({ error: 'GDACS feed currently unavailable', detail: e.message }); } });
app.get('/api/live/weather', async (req, res) => { const lat = Number(req.query.lat), lon = Number(req.query.lon); if (!Number.isFinite(lat) || !Number.isFinite(lon)) return res.status(400).json({ error: 'Valid lat and lon are required' }); try { const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code`; const r = await fetch(u); if (!r.ok) throw Error('Weather provider returned ' + r.status); res.json({ source: 'Open-Meteo', ...(await r.json()) }); } catch (e) { res.status(502).json({ error: 'Weather service unavailable', detail: e.message }); } });
app.get('/api/health', (req, res) => res.json({ status: 'ok', runtime: 'Node.js', mode: 'simulation+live-feed-endpoints' }));
app.listen(PORT, () => console.log(`RESQ-SWARM running at http://localhost:${PORT}`));
