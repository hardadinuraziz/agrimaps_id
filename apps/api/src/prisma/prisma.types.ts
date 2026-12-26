export const UserRole = {
  FARMER: 'FARMER',
  ADMIN: 'ADMIN',
  ANALYST: 'ANALYST',
  PLATFORM_SUPER_ADMIN: 'PLATFORM_SUPER_ADMIN',
  BILLING_ADMIN: 'BILLING_ADMIN',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const FarmStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED',
} as const;

export type FarmStatus = (typeof FarmStatus)[keyof typeof FarmStatus];

export const FieldStatus = {
  ACTIVE: 'ACTIVE',
  FALLOW: 'FALLOW',
  HARVESTED: 'HARVESTED',
  PLANNED: 'PLANNED',
} as const;

export type FieldStatus = (typeof FieldStatus)[keyof typeof FieldStatus];

export namespace Prisma {
  export type User = {
    id: string;
    email: string;
    name: string | null;
    role: UserRole;
    createdAt: Date;
    updatedAt: Date;
    farms?: Farm[];
  };

  export type Farm = {
    id: string;
    name: string;
    description: string | null;
    address: string | null;
    location: string | null;
    areaHectares: number | string | null;
    status: FarmStatus;
    userId: string;
    organizationId: string;
    financeEntityId: string | null;
    createdAt: Date;
    updatedAt: Date;
    user?: User;
    organization?: Organization;
    fields?: Field[];
    farmActivities?: FarmActivity[];
    harvests?: Harvest[];
  };

  export type Organization = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
    members?: Membership[];
    subscription?: Subscription;
  };

  export type Membership = {
    id: string;
    organizationId: string;
    userId: string;
    role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
    createdAt: Date;
    updatedAt: Date;
    organization?: Organization;
    user?: User;
  };

  export type Subscription = {
    id: string;
    plan: string;
    status: string;
    amount: number;
    currency: string;
    areaHectares: number | string | null;
    userId: string | null;
    organizationId: string | null;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    createdAt: Date;
    updatedAt: Date;
  };

  export type Field = {
    id: string;
    name: string;
    fieldCode: string | null;
    cropType: string | null;
    plantingDate: Date | null;
    harvestDate: Date | null;
    status: FieldStatus;
    areaHectares: number | string | null;
    perimeterMeters: number | string | null;
    boundaryGeoJson: string | null;
    farmId: string;
    createdAt: Date;
    updatedAt: Date;
    farm?: Farm;
    soilAnalyses?: SoilAnalysis[];
    cropCycles?: CropCycle[];
    satelliteImagery?: SatelliteImagery[];
    inventoryItems?: InventoryItem[];
    workOrders?: WorkOrder[];
    aiPredictions?: AIPrediction[];
    farmActivities?: FarmActivity[];
    harvests?: Harvest[];
  };

  export type UserCreateInput = {
    email: string;
    name?: string | null;
    role?: UserRole;
  };

  export type UserUpdateInput = Partial<UserCreateInput>;

  export type FarmCreateInput = {
    name: string;
    description?: string | null;
    address?: string | null;
    location?: string | null;
    areaHectares?: number | string | null;
    status?: FarmStatus;
    organizationId: string;
    user?: { connect: { id: string } };
  };

  export type FarmUpdateInput = Partial<FarmCreateInput>;

  export type FieldCreateInput = {
    name: string;
    fieldCode?: string | null;
    cropType?: string | null;
    plantingDate?: string | Date | null;
    harvestDate?: string | Date | null;
    status?: FieldStatus;
    areaHectares?: number | string | null;
    perimeterMeters?: number | string | null;
    boundaryGeoJson?: string | null;
    farm?: { connect: { id: string } };
  };

  export type FieldUpdateInput = Partial<FieldCreateInput>;

  export type CropCategory = {
    id: string;
    name: string;
    description: string | null;
    organizationId: string;
    createdAt: Date;
    updatedAt: Date;
    cropVarieties?: CropVariety[];
  };

  export type CropCategoryCreateInput = {
    name: string;
    description?: string | null;
    organizationId: string;
  };

  export type CropCategoryUpdateInput = Partial<CropCategoryCreateInput>;

  export type CropVariety = {
    id: string;
    name: string;
    categoryId: string | null;
    scientificName: string | null;
    family: string | null;
    season: string | null;
    maturityDays: number | null;
    optimalPhMin: number | string | null;
    optimalPhMax: number | string | null;
    waterRequirementMm: number | null;
    description: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  };

  export type CropCycle = {
    id: string;
    organizationId: string;
    farmId: string;
    fieldId: string;
    cropVarietyId: string | null;
    name: string;
    plantingDate: Date | null;
    expectedHarvest: Date | null;
    actualHarvest: Date | null;
    status: string;
    lifecycleStage: string | null;
    areaHectares: number | string | null;
    expectedYield: number | string | null;
    yieldKg: number | string | null;
    responsibleUserId: string | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type CropCycleCreateInput = {
    organizationId: string;
    farmId: string;
    fieldId: string;
    cropVarietyId?: string | null;
    name: string;
    plantingDate?: string | Date | null;
    expectedHarvest?: string | Date | null;
    status?: string;
    lifecycleStage?: string | null;
    areaHectares?: number | string | null;
    expectedYield?: number | string | null;
    yieldKg?: number | string | null;
    responsibleUserId?: string | null;
    notes?: string | null;
  };

  export type CropCycleUpdateInput = Partial<CropCycleCreateInput>;

  export type SoilAnalysis = {
    id: string;
    fieldId: string;
    sampleDate: Date;
    soilType: string | null;
    phLevel: number | string | null;
    nitrogen: number | string | null;
    phosphorus: number | string | null;
    potassium: number | string | null;
    organicMatter: number | string | null;
    moistureContent: number | string | null;
    status: string;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type SatelliteImagery = {
    id: string;
    fieldId: string;
    source: string;
    observationType: string;
    captureDate: Date;
    cloudCover: number | string | null;
    ndvi: number | string | null;
    evi: number | string | null;
    imageUrl: string | null;
    metadata: any;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  };

  export type InventoryItem = {
    id: string;
    fieldId: string | null;
    supplierId: string | null;
    organizationId: string;
    name: string;
    category: string;
    quantity: number | string;
    unit: string;
    minThreshold: number | string | null;
    costPerUnit: number | string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type InventoryMovement = {
    id: string;
    inventoryItemId: string;
    organizationId: string;
    type: string;
    quantity: number | string;
    unitCost: number | string | null;
    purchaseOrderId: string | null;
    referenceId: string | null;
    notes: string | null;
    createdAt: Date;
  };

  export type WorkOrder = {
    id: string;
    organizationId: string;
    fieldId: string | null;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    scheduledDate: Date | null;
    completedDate: Date | null;
    assignedToId: string | null;
    cost: number | string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type TraceabilityBatch = {
    id: string;
    cropCycleId: string | null;
    batchCode: string;
    productName: string;
    quantity: number | string | null;
    unit: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  };

  export type TraceabilityEvent = {
    id: string;
    traceabilityBatchId: string;
    eventType: string;
    location: string | null;
    timestamp: Date;
    actorId: string | null;
    notes: string | null;
    evidenceUrl: string | null;
    metadata: any;
  };

  export type AIPrediction = {
    id: string;
    organizationId: string;
    fieldId: string | null;
    cropCycleId: string | null;
    type: string;
    status: string;
    inputData: any;
    result: any;
    confidence: number | string | null;
    actualOutcome: any;
    evaluationScore: number | string | null;
    modelVersionId: string | null;
    predictedAt: Date | null;
    evaluatedAt: Date | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type AIPredictionCreateInput = {
    organizationId: string;
    fieldId?: string | null;
    cropCycleId?: string | null;
    type: string;
    status?: string;
    inputData?: any;
    result?: any;
    confidence?: number | string | null;
    modelVersionId?: string | null;
    predictedAt?: string | Date | null;
    notes?: string | null;
  };

  export type AIPredictionUpdateInput = Partial<AIPredictionCreateInput>;

  export type ModelVersion = {
    id: string;
    name: string;
    version: string;
    type: string;
    description: string | null;
    isActive: boolean;
    metrics: any;
    trainedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type ModelVersionCreateInput = {
    name: string;
    version: string;
    type: string;
    description?: string | null;
    isActive?: boolean;
    metrics?: any;
    trainedAt?: string | Date | null;
  };

  export type ModelVersionUpdateInput = Partial<ModelVersionCreateInput>;

  export type MarketplaceListingStatus =
    | 'DRAFT'
    | 'ACTIVE'
    | 'PAUSED'
    | 'SOLD'
    | 'ARCHIVED';

  export type MarketplaceCategory =
    | 'SEED'
    | 'FERTILIZER'
    | 'PESTICIDE'
    | 'EQUIPMENT'
    | 'PRODUCE'
    | 'SERVICE'
    | 'LAND_LEASE';

  export type IntegrationType =
    | 'WEATHER'
    | 'SATELLITE'
    | 'PAYMENT'
    | 'LOGISTICS'
    | 'ACCOUNTING'
    | 'OTHER';

  export type IntegrationStatus = 'CONNECTED' | 'DISCONNECTED' | 'ERROR';

  export type MarketplaceListing = {
    id: string;
    organizationId: string;
    sellerId: string;
    title: string;
    description: string | null;
    category: MarketplaceCategory;
    quantity: number | string | null;
    unit: string | null;
    price: number | string;
    currency: string;
    location: string | null;
    latitude: number | string | null;
    longitude: number | string | null;
    status: MarketplaceListingStatus;
    images: any;
    metadata: any;
    createdAt: Date;
    updatedAt: Date;
  };

  export type Integration = {
    id: string;
    organizationId: string;
    type: IntegrationType;
    provider: string;
    status: IntegrationStatus;
    config: any;
    credentials: any;
    lastSyncedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type FarmActivity = {
    id: string;
    organizationId: string;
    farmId: string;
    fieldId: string | null;
    cropCycleId: string | null;
    category: string;
    activityDate: Date;
    responsibleUserId: string;
    description: string | null;
    inputMaterials: any;
    quantity: number | string | null;
    unit: string | null;
    laborHours: number | string | null;
    laborCost: number | string | null;
    attachments: any;
    evidenceUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type FarmActivityCreateInput = {
    organizationId: string;
    farmId: string;
    fieldId?: string | null;
    cropCycleId?: string | null;
    category: string;
    activityDate: string | Date;
    responsibleUserId: string;
    description?: string | null;
    inputMaterials?: any;
    quantity?: number | string | null;
    unit?: string | null;
    laborHours?: number | string | null;
    laborCost?: number | string | null;
    attachments?: any;
    evidenceUrl?: string | null;
  };

  export type FarmActivityUpdateInput = Partial<FarmActivityCreateInput>;

  export type Harvest = {
    id: string;
    organizationId: string;
    farmId: string;
    fieldId: string;
    cropCycleId: string;
    harvestDate: Date;
    harvestQuantity: number | string;
    unit: string;
    qualityGrade: string;
    rejectedQuantity: number | string | null;
    acceptedQuantity: number | string | null;
    batchCode: string | null;
    responsibleUserId: string;
    evidenceUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type HarvestCreateInput = {
    organizationId: string;
    farmId: string;
    fieldId: string;
    cropCycleId: string;
    harvestDate: string | Date;
    harvestQuantity: number | string;
    unit: string;
    qualityGrade: string;
    rejectedQuantity?: number | string | null;
    acceptedQuantity?: number | string | null;
    batchCode?: string | null;
    responsibleUserId: string;
    evidenceUrl?: string | null;
  };

  export type HarvestUpdateInput = Partial<HarvestCreateInput>;

  export const CropLifecycleStage = {
    LAND_PREPARATION: 'LAND_PREPARATION',
    PLANTING: 'PLANTING',
    GERMINATION: 'GERMINATION',
    VEGETATIVE_GROWTH: 'VEGETATIVE_GROWTH',
    FLOWERING: 'FLOWERING',
    FRUIT_DEVELOPMENT: 'FRUIT_DEVELOPMENT',
    HARVEST: 'HARVEST',
    POST_HARVEST: 'POST_HARVEST',
    FIELD_RECOVERY: 'FIELD_RECOVERY',
  } as const;

  export type CropLifecycleStage = (typeof CropLifecycleStage)[keyof typeof CropLifecycleStage];

  export const ObservationType = {
    SATELLITE: 'SATELLITE',
    MANUAL: 'MANUAL',
  } as const;

  export type ObservationType = (typeof ObservationType)[keyof typeof ObservationType];

  export const ActivityCategory = {
    LAND_PREPARATION: 'LAND_PREPARATION',
    PLANTING: 'PLANTING',
    FERTILIZATION: 'FERTILIZATION',
    IRRIGATION: 'IRRIGATION',
    PEST_CONTROL: 'PEST_CONTROL',
    DISEASE_INSPECTION: 'DISEASE_INSPECTION',
    WEEDING: 'WEEDING',
    PRUNING: 'PRUNING',
    EQUIPMENT_USAGE: 'EQUIPMENT_USAGE',
    HARVEST: 'HARVEST',
    OTHER: 'OTHER',
  } as const;

  export type ActivityCategory = (typeof ActivityCategory)[keyof typeof ActivityCategory];

  export const HarvestQualityGrade = {
    GRADE_A: 'GRADE_A',
    GRADE_B: 'GRADE_B',
    GRADE_C: 'GRADE_C',
    REJECTED: 'REJECTED',
  } as const;

  export type HarvestQualityGrade = (typeof HarvestQualityGrade)[keyof typeof HarvestQualityGrade];

  export type Supplier = {
    id: string;
    organizationId: string;
    name: string;
    contactPerson: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    taxId: string | null;
    status: string;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type SupplierCreateInput = {
    name: string;
    contactPerson?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    taxId?: string | null;
    status?: string;
    notes?: string | null;
  };

  export type SupplierUpdateInput = Partial<SupplierCreateInput>;

  export type PurchaseOrder = {
    id: string;
    organizationId: string;
    supplierId: string;
    poNumber: string;
    status: string;
    orderDate: Date;
    expectedDelivery: Date | null;
    receivedDate: Date | null;
    totalAmount: number | string | null;
    notes: string | null;
    createdById: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type PurchaseOrderCreateInput = {
    organizationId: string;
    supplierId: string;
    poNumber: string;
    status?: string;
    expectedDelivery?: string | Date | null;
    notes?: string | null;
    createdById?: string | null;
  };

  export type PurchaseOrderUpdateInput = Partial<PurchaseOrderCreateInput>;

  export type PurchaseOrderItem = {
    id: string;
    purchaseOrderId: string;
    inventoryItemId: string | null;
    itemName: string;
    category: string;
    quantityOrdered: number | string;
    quantityReceived: number | string | null;
    unit: string;
    unitCost: number | string;
    totalCost: number | string;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  };

  export type PurchaseOrderItemCreateInput = {
    purchaseOrderId: string;
    inventoryItemId?: string | null;
    itemName: string;
    category: string;
    quantityOrdered: number | string;
    quantityReceived?: number | string | null;
    unit: string;
    unitCost: number | string;
    totalCost: number | string;
    notes?: string | null;
  };

  export type PurchaseOrderItemUpdateInput = Partial<PurchaseOrderItemCreateInput>;

  export type InventoryItemCreateInput = {
    fieldId?: string | null;
    supplierId?: string | null;
    name: string;
    category: string;
    quantity?: number | string;
    unit: string;
    minThreshold?: number | string | null;
    costPerUnit?: number | string | null;
  };

  export type InventoryItemUpdateInput = Partial<InventoryItemCreateInput>;

  export type InventoryMovementCreateInput = {
    inventoryItemId: string;
    organizationId: string;
    type: string;
    quantity: number | string;
    unitCost?: number | string | null;
    purchaseOrderId?: string | null;
    referenceId?: string | null;
    notes?: string | null;
  };

  export type InventoryMovementUpdateInput = Partial<InventoryMovementCreateInput>;

  export type WorkOrderCreateInput = {
    organizationId: string;
    fieldId?: string | null;
    title: string;
    description?: string | null;
    status?: string;
    priority?: string;
    scheduledDate?: string | Date | null;
    assignedToId?: string | null;
    cost?: number | string | null;
  };

  export type WorkOrderUpdateInput = Partial<WorkOrderCreateInput>;

export const SupplierStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  BLACKLISTED: 'BLACKLISTED',
} as const;

export type SupplierStatus = (typeof SupplierStatus)[keyof typeof SupplierStatus];

export const PurchaseOrderStatus = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  PARTIALLY_RECEIVED: 'PARTIALLY_RECEIVED',
  RECEIVED: 'RECEIVED',
  CANCELLED: 'CANCELLED',
} as const;

export type PurchaseOrderStatus = (typeof PurchaseOrderStatus)[keyof typeof PurchaseOrderStatus];

export const FeatureBillingType = {
  INCLUDED_IN_PLAN: 'INCLUDED_IN_PLAN',
  PAID_ADDON: 'PAID_ADDON',
  USAGE_BASED: 'USAGE_BASED',
  ONE_TIME_SERVICE: 'ONE_TIME_SERVICE',
  ENTERPRISE_CUSTOM: 'ENTERPRISE_CUSTOM',
} as const;

export type FeatureBillingType = (typeof FeatureBillingType)[keyof typeof FeatureBillingType];

export const FeatureStatus = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  DEPRECATED: 'DEPRECATED',
} as const;

export type FeatureStatus = (typeof FeatureStatus)[keyof typeof FeatureStatus];

export type FeatureCatalog = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  isAvailable: boolean;
  meteringType: string;
  defaultLimits: any;
  billingType: FeatureBillingType;
  publicationStatus: FeatureStatus;
  standaloneAmount: number | null;
  standaloneCurrency: string | null;
  standaloneInterval: string | null;
  requiredDependencies: any;
  createdAt: Date;
  updatedAt: Date;
};

export type FeatureDependency = {
  id: string;
  featureId: string;
  dependsOnId: string;
  required: boolean;
  createdAt: Date;
};
}
