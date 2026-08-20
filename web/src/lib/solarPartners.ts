// web/src/lib/solarPartners.ts

export interface SolarPartner {
  id: string;
  name: string;
  segment: string;
  location: string;
  website: string;
  phone: string;
  email: string;
  notes: string;
  verified: boolean;
  rating?: number;
  projectsCompleted?: number;
}

export const solarPartners: SolarPartner[] = [
  { 
    id: '1', 
    name: 'Davis & Shirtliff Group', 
    segment: 'Distributor/Installer (Industrial)', 
    location: 'Nairobi, Kenya', 
    website: 'https://www.davisandshirtliff.com', 
    phone: '+254 711 079 000', 
    email: 'ContactCenter@dayliff.com', 
    notes: 'Major East Africa supplier since 1946; water pumps, generators, solar.', 
    verified: true,
    rating: 4.9,
    projectsCompleted: 500
  },
  { 
    id: '2', 
    name: 'M-KOPA Solar', 
    segment: 'Pay-As-You-Go / Residential', 
    location: 'Nairobi, Kenya', 
    website: 'https://www.m-kopa.com', 
    phone: '+254 707 333 222', 
    email: 'info@m-kopa.com', 
    notes: 'Largest PAYGo solar player in Kenya; strong fit for auto-refill model.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 10000
  },
  { 
    id: '3', 
    name: 'Delta Energy Systems (Kenya) Ltd', 
    segment: 'Distributor/Installer', 
    location: 'Nairobi, Kenya', 
    website: 'https://www.deltaenergysystems.co.ke/', 
    phone: '+254 20 5144388', 
    email: 'sales@deltaenergysystems.co.ke', 
    notes: 'Solar design, importation and distribution since 2002.', 
    verified: true,
    rating: 4.7,
    projectsCompleted: 350
  },
  { 
    id: '4', 
    name: 'PowerGen Renewable Energy', 
    segment: 'Off-grid / Mini-grid', 
    location: 'Nairobi, Kenya', 
    website: 'https://powergen-renewable-energy.com/', 
    phone: '+254 20 2014648', 
    email: 'info@powergen-re.com', 
    notes: 'Off-grid solar power, solar pumping, mini-grids.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 120
  },
  { 
    id: '5', 
    name: 'SunCulture', 
    segment: 'Off-grid / Agri-solar (IoT)', 
    location: 'Nairobi, Kenya', 
    website: 'https://sunculture.io/', 
    phone: '0800 721 042', 
    email: 'sales@sunculture.io', 
    notes: 'IoT-enabled solar irrigation systems for smallholder farmers.', 
    verified: true,
    rating: 4.9,
    projectsCompleted: 800
  },
  { 
    id: '6', 
    name: 'd.light', 
    segment: 'Pay-As-You-Go / Residential', 
    location: 'Ngong Road, Nairobi', 
    website: 'https://www.dlight.com/', 
    phone: '+254 709 265 000', 
    email: 'info@dlight.com', 
    notes: 'PAYGo solar products, major regional player.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 5000
  },
  { 
    id: '7', 
    name: 'Solinc East Africa', 
    segment: 'Manufacturer', 
    location: 'Moi Road, Naivasha', 
    website: 'https://solinc.co.ke', 
    phone: '+254 715 255 025', 
    email: 'sales@solinc.co.ke', 
    notes: "East Africa's first PV panel producer, since 2011.", 
    verified: true,
    rating: 4.7,
    projectsCompleted: 200
  },
  { 
    id: '8', 
    name: 'Sunspot Energy', 
    segment: 'Installer/Engineering', 
    location: 'Nairobi, Kenya', 
    website: 'https://sunspot.co.ke/', 
    phone: '+254 725 697 704', 
    email: 'info@sunspot.co.ke', 
    notes: 'Project engineering, installation, maintenance since 2013.', 
    verified: true,
    rating: 4.5,
    projectsCompleted: 150
  },
  { 
    id: '9', 
    name: 'Plexus Energy', 
    segment: 'Commercial Installer', 
    location: 'Ringroad Westlands, Nairobi', 
    website: 'https://www.plexus-energy.co.ke/', 
    phone: '+254 720 202 040', 
    email: 'info@plexus-energy.co.ke', 
    notes: 'Commercial solar for factories, schools, off-grid and grid-tied.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 90
  },
  { 
    id: '10', 
    name: 'Green Energy Africa', 
    segment: 'Off-Grid Solar', 
    location: 'Nairobi, Kenya', 
    website: 'https://greenenergyafrica.co.ke/', 
    phone: '+254 722 747 146', 
    email: 'info@greenenergyafrica.co.ke', 
    notes: 'Off-grid solar systems and solar-powered water pumps.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 210
  },
];

export const collaborativeProjects = [
  { id: '1', title: 'Nakuru School Solarization', company: 'Sunspot Energy', targetAmount: 15000, raisedAmount: 8500, sharesAvailable: 650, sharePrice: 10, yield: '8.5%', deadline: '2024-12-31' },
  { id: '2', title: 'Mombasa Hotel Grid-Tie Upgrade', company: 'Plexus Energy', targetAmount: 45000, raisedAmount: 12000, sharesAvailable: 3300, sharePrice: 10, yield: '9.2%', deadline: '2025-03-15' },
  { id: '3', title: 'Rural Clinic Off-Grid Microgrid', company: 'PowerGen Renewable Energy', targetAmount: 25000, raisedAmount: 21000, sharesAvailable: 400, sharePrice: 10, yield: '7.8%', deadline: '2024-11-30' },
];
