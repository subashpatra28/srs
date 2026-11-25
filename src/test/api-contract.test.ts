import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const backend = (path: string) => resolve(process.cwd(), 'backend', path);

describe('frontend/backend route contracts', () => {
  it('defines the device detail and delete routes used by the device service', () => {
    const routes = readFileSync(backend('app/api/endpoints/devices.py'), 'utf8');
    const service = readFileSync(resolve(process.cwd(), 'src/services/deviceService.ts'), 'utf8');
    expect(routes).toContain('@router.get("/{device_id}"');
    expect(routes).toContain('@router.delete("/{device_id}"');
    expect(service).toContain('/devices/${id}');
  });

  it('uses the supported attendance export report type for department analytics', () => {
    const routes = readFileSync(backend('app/api/endpoints/reports.py'), 'utf8');
    const page = readFileSync(resolve(process.cwd(), 'src/components/Dashboard/Reports/DepartmentAnalyticsPage.tsx'), 'utf8');
    expect(routes).toContain('("attendance", "payroll")');
    expect(page).toContain("type: 'attendance'");
  });
});
