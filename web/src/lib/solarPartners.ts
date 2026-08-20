// web/src/lib/solarPartners.ts
export interface SolarPartner {
  id: string;
  name: string;
  location: string;
  specialization: 'Residential' | 'Commercial' | 'Industrial' | 'Off-Grid';
  rating: number;
  projectsCompleted: number;
  contactEmail: string;
  phone: string;
  verified: boolean;
}

// NOTE: Replace this mock array with a fetch() call to your actual spreadsheet/CSV data
export const solarPartners: SolarPartner[] = [
  {
    id: '1',
    name: 'SunTech Solutions Kenya',
    location: 'Nairobi, Kenya',
    specialization: 'Residential',
    rating: 4.8,
    projectsCompleted: 120,
    contactEmail: 'info@suntech.co.ke',
    phone: '+254 700 123 456',
    verified: true,
  },
  {
    id: '2',
    name: 'EcoPower Africa',
    location: 'Mombasa, Kenya',
    specialization: 'Commercial',
    rating: 4.9,
    projectsCompleted: 45,
    contactEmail: 'sales@ecopower.africa',
    phone: '+254 711 987 654',
    verified: true,
  },
  {
    id: '3',
    name: 'OffGrid Innovations',
    location: 'Kisumu, Kenya',
    specialization: 'Off-Grid',
    rating: 4.7,
    projectsCompleted: 310,
    contactEmail: 'support@offgrid.co.ke',
    phone: '+254 722 333 444',
    verified: true,
  },
  {
    id: '4',
    name: 'Industrial Solar Corp',
    location: 'Nakuru, Kenya',
    specialization: 'Industrial',
    rating: 4.6,
    projectsCompleted: 28,
    contactEmail: 'projects@industrialsolar.co.ke',
    phone: '+254 733 555 666',
    verified: true,
  },
];
