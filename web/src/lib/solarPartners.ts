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
  imageUrl: string; // <-- MUST BE imageUrl, NOT logoUrl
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
    projectsCompleted: 500,
    imageUrl: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '2', 
    name: 'M-KOPA Solar', 
    segment: 'Pay-As-You-Go / Residential', 
    location: 'Nairobi, Kenya (nationwide)', 
    website: 'https://www.m-kopa.com', 
    phone: '+254 707 333 222', 
    email: 'info@m-kopa.com', 
    notes: 'Largest PAYGo solar player in Kenya; strong fit for auto-refill model.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 10000,
    imageUrl: 'https://images.unsplash.com/photo-1548347446-176a190af475?auto=format&fit=crop&q=80&w=800'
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
    projectsCompleted: 350,
    imageUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '4', 
    name: 'PowerGen Renewable Energy', 
    segment: 'Off-grid / Mini-grid', 
    location: 'Nairobi, Kenya (East & West Africa)', 
    website: 'https://powergen-renewable-energy.com/', 
    phone: '020 2014648', 
    email: 'info@powergen-re.com', 
    notes: 'Off-grid solar power, solar pumping, mini-grids.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 120,
    imageUrl: 'https://images.unsplash.com/photo-1591439657848-9f4b57493e37?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '5', 
    name: 'OFGEN Kenya Limited', 
    segment: 'Commercial/Industrial (Design-Build)', 
    location: 'Nairobi, Kenya', 
    website: 'https://ofgen.africa/', 
    phone: '+254 712 287 088', 
    email: 'talk2us@ofgen.africa', 
    notes: 'Solar project design, procurement, construction, finance for businesses.', 
    verified: true,
    rating: 4.7,
    projectsCompleted: 85,
    imageUrl: 'https://images.unsplash.com/photo-1573455703330-97168ac6e1e4?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '6', 
    name: 'Sunspot Energy', 
    segment: 'Installer/Engineering', 
    location: 'Nairobi, Kenya', 
    website: 'https://sunspot.co.ke/', 
    phone: '+254 725 697 704', 
    email: 'info@sunspot.co.ke', 
    notes: 'Project engineering, installation, maintenance since 2013.', 
    verified: true,
    rating: 4.5,
    projectsCompleted: 150,
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '7', 
    name: 'Voltmatic Energy Solutions', 
    segment: 'Residential/Commercial Installer', 
    location: 'Kenya', 
    website: 'https://voltmaticenergysolutions.co.ke/', 
    phone: '+254 759 493 610', 
    email: 'info@voltmaticenergysolutions.co.ke', 
    notes: 'Solar systems, solar water heating, backup systems.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 95,
    imageUrl: 'https://images.unsplash.com/photo-1592833159057-65a2845730bd?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '8', 
    name: 'EOS Solar', 
    segment: 'Engineering (Solar/Wind/Telecom)', 
    location: 'Nairobi, Kenya', 
    website: 'https://www.eos.co.ke/', 
    phone: '+254 710 367 763', 
    email: 'info@eos.co.ke', 
    notes: 'Renewable energy and telecom engineering firm.', 
    verified: true,
    rating: 4.7,
    projectsCompleted: 110,
    imageUrl: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '9', 
    name: 'Kenya Solar Energy Ltd (KENSEN)', 
    segment: 'Distributor/Installer', 
    location: 'Kenya', 
    website: 'https://www.kensen.co.ke/', 
    phone: '+254 722 667 912', 
    email: 'info@kensen.com', 
    notes: '10+ years in renewable energy sector.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 200,
    imageUrl: 'https://images.unsplash.com/photo-1508514204854-9456dd55f3f3?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '10', 
    name: 'Solar City Eco Energies', 
    segment: 'Residential Installer', 
    location: 'Nakuru, Kenya', 
    website: 'https://solarcityecoenergies.co.ke/', 
    phone: '+254 796 073 835', 
    email: 'solarcityecoenergies0@gmail.com', 
    notes: 'Off-grid systems, solar water heaters, financing options.', 
    verified: true,
    rating: 4.5,
    projectsCompleted: 78,
    imageUrl: 'https://images.unsplash.com/photo-1558449028-b53a39d100fc?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '11', 
    name: 'Green Energy Africa', 
    segment: 'Off-Grid Solar', 
    location: 'Nairobi, Kenya', 
    website: 'https://greenenergyafrica.co.ke/', 
    phone: '+254 722 747 146', 
    email: 'info@greenenergyafrica.co.ke', 
    notes: 'Off-grid solar systems and solar-powered water pumps.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 210,
    imageUrl: 'https://images.unsplash.com/photo-1548617904-01763041674e?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '12', 
    name: 'Premier Solar Group', 
    segment: 'Manufacturer/Distributor', 
    location: 'India- Kenya', 
    website: 'https://www.premierenergies.com', 
    phone: '+91 4027 744 415', 
    email: 'sales@premierenergies.com', 
    notes: 'Solar distribution manufacturer.', 
    verified: true,
    rating: 4.4,
    projectsCompleted: 320,
    imageUrl: 'https://images.unsplash.com/photo-1613665813446-82a78c5e8a1d?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '13', 
    name: 'd.light', 
    segment: 'Pay-As-You-Go / Residential', 
    location: 'Ngong Road, Nairobi', 
    website: 'https://www.dlight.com/', 
    phone: '+254 709 265 000', 
    email: 'info@dlight.com', 
    notes: 'PAYGo solar products, major regional player.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 5000,
    imageUrl: 'https://images.unsplash.com/photo-1518306388130-278e2be56e9e?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '14', 
    name: 'Sun King (Greenlight Planet)', 
    segment: 'Pay-As-You-Go / Residential', 
    location: 'Arwings Kodhek road, Nairobi', 
    website: 'https://ke.sunking.com/', 
    phone: '+254 800 724 878', 
    email: 'sales@greenlightplanet.com', 
    notes: 'PAYGo solar products, major regional player.', 
    verified: true,
    rating: 4.7,
    projectsCompleted: 8000,
    imageUrl: 'https://images.unsplash.com/photo-1611365892117-00ac5ef43c90?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '15', 
    name: 'SunCulture', 
    segment: 'Off-grid / Agri-solar (IoT irrigation)', 
    location: 'Nairobi, Kenya', 
    website: 'https://sunculture.io/', 
    phone: '0800 721 042', 
    email: 'sales@sunculture.io', 
    notes: 'IoT-enabled solar irrigation systems for smallholder farmers.', 
    verified: true,
    rating: 4.9,
    projectsCompleted: 800,
    imageUrl: 'https://images.unsplash.com/photo-1530210124550-9152c288e7b7?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '16', 
    name: 'Solinc East Africa', 
    segment: 'Manufacturer', 
    location: 'Moi Road, Naivasha', 
    website: 'https://solinc.co.ke', 
    phone: '+254 715 255 025', 
    email: 'sales@solinc.co.ke', 
    notes: "East Africa's first PV panel producer, since 2011.", 
    verified: true,
    rating: 4.7,
    projectsCompleted: 200,
    imageUrl: 'https://images.unsplash.com/photo-1558449028-b53a39d100fc?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '17', 
    name: 'Go Solar Systems Ltd', 
    segment: 'Residential/Commercial Installer', 
    location: 'Kampala Road, Nairobi', 
    website: 'https://www.gosolar.co.ke/', 
    phone: '+254 712 860 500', 
    email: 'info@gosolar.co.ke', 
    notes: '3000+ residential and commercial installs since 2003.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 3000,
    imageUrl: 'https://images.unsplash.com/photo-1613665813446-82a78c5e8a1d?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '18', 
    name: 'Plexus Energy', 
    segment: 'Commercial Installer', 
    location: 'Ringroad Westlands, Nairobi', 
    website: 'https://www.plexus-energy.co.ke/', 
    phone: '+254 720 202 040', 
    email: 'info@plexus-energy.co.ke', 
    notes: 'Commercial solar for factories, schools, off-grid and grid-tied.', 
    verified: true,
    rating: 4.8,
    projectsCompleted: 90,
    imageUrl: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '19', 
    name: 'Zaion Solar Kenya', 
    segment: 'Residential/Commercial Installer', 
    location: 'Duruma Road, Nairobi', 
    website: 'https://zaionsolarkenya.co.ke/', 
    phone: '+254 719 265 762', 
    email: 'info@zaionsolarkenya.co.ke', 
    notes: 'Installation and maintenance for homes and businesses.', 
    verified: true,
    rating: 4.5,
    projectsCompleted: 125,
    imageUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=800'
  },
  { 
    id: '20', 
    name: 'Powerpoint Systems (E.A) Ltd', 
    segment: 'Hybrid/Industrial Systems', 
    location: 'Lusaka Road, Nairobi', 
    website: 'https://powerpointsystemsltd.com/', 
    phone: '0800 721 233', 
    email: 'info@powerpoint.co.ke', 
    notes: 'Founded 2002; hybrid and stand-alone systems, industrial design.', 
    verified: true,
    rating: 4.6,
    projectsCompleted: 280,
    imageUrl: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&q=80&w=800'
  },
];

export const collaborativeProjects = [
  { id: '1', title: 'Nakuru School Solarization', company: 'Sunspot Energy', targetAmount: 15000, raisedAmount: 8500, sharesAvailable: 650, sharePrice: 10, yield: '8.5%', deadline: '2024-12-31' },
  { id: '2', title: 'Mombasa Hotel Grid-Tie Upgrade', company: 'Plexus Energy', targetAmount: 45000, raisedAmount: 12000, sharesAvailable: 3300, sharePrice: 10, yield: '9.2%', deadline: '2025-03-15' },
  { id: '3', title: 'Rural Clinic Off-Grid Microgrid', company: 'PowerGen Renewable Energy', targetAmount: 25000, raisedAmount: 21000, sharesAvailable: 400, sharePrice: 10, yield: '7.8%', deadline: '2024-11-30' },
];
