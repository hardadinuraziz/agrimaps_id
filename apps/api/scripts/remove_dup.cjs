const fs = require('fs');
const p = '../../database/prisma/schema.prisma';
let c = fs.readFileSync(p, 'utf8');
const start = c.indexOf('model SupportTicket {\n  id             String   @id @default(cuid())\n  organizationId String\n  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)\n  subject        String\n  description    String\n  category       String   @default("OTHER")');
const end = c.indexOf('@@index([createdAt])\n}\n', start) + '@@index([createdAt])\n}\n'.length;
if (start !== -1 && end > start) {
  c = c.slice(0, start) + c.slice(end);
  fs.writeFileSync(p, c);
  console.log('removed duplicate, new length: ' + c.length);
} else {
  console.log('not found, start=' + start);
}
EOF