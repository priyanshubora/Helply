
export const LOCATIONS = {
  "Clement Town": [30.2695, 78.0075],
  "Prem Nagar": [30.3365, 77.9510],
  "Rajpur Road": [30.3670, 78.0780],
  "Patel Nagar": [30.2990, 78.0180],
  "Dalanwala": [30.3210, 78.0600],
  "Raipur": [30.3150, 78.1050],
  "ISBT": [30.2850, 77.9980],
  "Ballupur": [30.3350, 78.0100],
  "Race Course": [30.3080, 78.0470],
  "Vasant Vihar": [30.3240, 77.9910],
} as const;

export type Locality = keyof typeof LOCATIONS;
