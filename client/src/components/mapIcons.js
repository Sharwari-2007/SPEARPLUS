import L from 'leaflet';

export const requesterPulseIcon = L.divIcon({
  className: '',
  html: `<div class="sos-pulse-marker"><div class="pulse-ring"></div><div class="pulse-core"></div></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

export function createColorPin(colorHex, label = '') {
  return L.divIcon({
    className: '',
    html: `<div class="sp-pin" style="background-color:${colorHex};">${label}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
}

export const MAP_ICONS = {
  REQUESTER: requesterPulseIcon,
  EXACT: createColorPin('#10b981', '1'),
  EQUIVALENT: createColorPin('#2563eb', '2'),
  DARK_PENDING: createColorPin('#f59e0b', '?'),
  DARK_CONFIRMED: createColorPin('#059669', '✓'),
  WORKSHOP: createColorPin('#7c3aed', 'W'),
  FACTORY: createColorPin('#0f172a', 'F'),
  DEALER: createColorPin('#0284c7', 'D'),
};
