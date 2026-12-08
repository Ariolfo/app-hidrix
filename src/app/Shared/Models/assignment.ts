/** Proyecto / grupo de estaciones. */
export interface Project {
  id: number;
  name: string;
  description?: string | null;
  leaderName?: string | null;
  leaderEmail?: string | null;
  countryId?: number | null;
  countryName?: string | null;
  active: boolean;
  stationCount: number;
  retainedStationCount?: number;
  deletedAt?: string | null;
  purgeAt?: string | null;
}

export interface ProjectOption {
  id: number;
  name: string;
  countryName?: string | null;
}

export interface UpsertProjectPayload {
  name: string;
  description?: string | null;
  leaderName: string;
  leaderEmail: string;
  countryId: number;
}

/** Sensor lógico Visualiti (M###-n) con proyecto (o sin asignar). */
export interface ProjectStation {
  serial: string;
  deviceName?: string | null;
  cropName?: string | null;
  countryName?: string | null;
  projectId?: number | null;
  projectName?: string | null;
}

export interface ProjectStationGroup {
  projectId: number;
  projectName: string;
  countryName?: string | null;
  stations: ProjectStation[];
}

export interface ProjectStationsOverview {
  projects: ProjectStationGroup[];
  unassigned: ProjectStation[];
}

/** Agricultor (rol User). */
export interface FarmerUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  countryId?: number | null;
  countryName?: string | null;
}

/** Sensor lógico (M###-n) que se puede asignar. */
export interface AssignableStation {
  serial: string;
  deviceName?: string | null;
  cropName?: string | null;
  countryName?: string | null;
  projectId?: number | null;
  projectName?: string | null;
}

export interface FarmerAssignOptions {
  unrestricted: boolean;
  isLeader: boolean;
  countryNames: string[];
  projectNames: string[];
  farmers: FarmerUser[];
  stations: AssignableStation[];
}

export interface FarmerStationList {
  unrestricted: boolean;
  isLeader: boolean;
  countryNames: string[];
  projectNames: string[];
  items: FarmerStation[];
}

/** Asignación sensor lógico → agricultor. */
export interface FarmerStation {
  id: number;
  farmerId: string;
  farmerName: string;
  farmerEmail: string;
  serial: string;
  deviceName?: string | null;
  visualitiCropName?: string | null;
  hasVisualitiCrop: boolean;
  cropId?: number | null;
  cropName?: string | null;
  countryName?: string | null;
  projectId?: number | null;
  projectName?: string | null;
  canManage: boolean;
}

export interface AssignFarmerStationPayload {
  farmerId: string;
  serial: string;
  cropId?: number | null;
}
