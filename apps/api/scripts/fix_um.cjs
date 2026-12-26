const fs = require('fs');
const p = '../../database/prisma/schema.prisma';
let c = fs.readFileSync(p, 'utf8');
const insert = `model UnitOfMeasure {
  id          String   @id @default(cuid())
  organizationId String?
  organization Organization? @relation(fields: [organizationId], references: [id], onDelete: SetNull)
  code        String   @unique
  name        String
  type        String
  symbol      String?
  isSystem    Boolean  @default(false)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  createdBy   String?

  @@index([organizationId])
  @@index([code])
  @@index([type])
  @@index([isActive])
}

`;
const marker = 'model Material {';
const idx = c.indexOf(marker);
if (idx !== -1) {
  c = c.slice(0, idx) + insert + c.slice(idx);
  fs.writeFileSync(p, c);
  console.log('done');
} else {
  console.log('marker not found');
}
EOF