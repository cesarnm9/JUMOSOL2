import { ShiftActivity, WorkerAssignment, Worker, FormatMaterial, Auxiliary, Format } from '../types';

export interface ActivityCost {
  activityId: string;
  laborCost: number;
  auxiliaryCost: number;
  totalCost: number;
  unitCost: number;
}

export const CostService = {
  calculateActivityCosts(
    activity: ShiftActivity,
    assignments: WorkerAssignment[],
    formatMaterials: FormatMaterial[],
    auxiliaries: Auxiliary[],
    format?: Format
  ): ActivityCost {
    const activityId = activity.id;
    
    // 1. Labor Cost
    // Duration in hours
    const start = new Date(activity.started_at).getTime();
    const end = activity.ended_at ? new Date(activity.ended_at).getTime() : Date.now();
    const durationHours = Math.max(0, (end - start) / (1000 * 60 * 60));
    
    // Get workers assigned to this shift/activity
    // For now, we use all workers assigned to the shift during this activity's time
    const laborCost = assignments.reduce((acc, assignment) => {
      if (!assignment.worker || !assignment.worker.hourly_cost) return acc;
      
      // Check if worker was assigned during this activity
      const assignedAt = new Date(assignment.assigned_at).getTime();
      const unassignedAt = assignment.unassigned_at ? new Date(assignment.unassigned_at).getTime() : Infinity;
      
      // Overlap calculation
      const overlapStart = Math.max(start, assignedAt);
      const overlapEnd = Math.min(end, unassignedAt);
      
      if (overlapStart < overlapEnd) {
        const overlapHours = (overlapEnd - overlapStart) / (1000 * 60 * 60);
        return acc + (overlapHours * assignment.worker.hourly_cost);
      }
      
      return acc;
    }, 0);

    // 2. Auxiliary Cost
    let auxiliaryCost = 0;
    if (format || activity.format) {
      const currentFormat = format || activity.format;
      const materials = formatMaterials.filter(m => m.format_code === currentFormat?.code);
      
      materials.forEach(material => {
        // Find auxiliary by name or reference (assuming material_name matches auxiliary name for now)
        const auxiliary = auxiliaries.find(a => 
          a.name.toLowerCase() === material.material_name.toLowerCase() || 
          a.code === material.reference
        );
        
        if (auxiliary && auxiliary.unit_cost) {
          // Cost = produced units * quantity per unit * unit cost
          const units = activity.produced_units || 0;
          auxiliaryCost += units * material.quantity * auxiliary.unit_cost;
        }
      });
    }

    const totalCost = laborCost + auxiliaryCost;
    const unitCost = (activity.produced_units && activity.produced_units > 0) 
      ? totalCost / activity.produced_units 
      : 0;

    return {
      activityId,
      laborCost,
      auxiliaryCost,
      totalCost,
      unitCost
    };
  }
};
