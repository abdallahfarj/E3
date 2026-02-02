/* ========== ADVANCED D3.JS HEALTH SCORE SYSTEM ========== */

// Health Score Calculation Engine
class HealthScoreEngine {
  constructor() {
    this.weights = {
      breakdowns: 0.35,
      lastMaintenance: 0.25,
      inspectionResults: 0.25,
      operatingHours: 0.15
    };
  }

  calculateHealthScore(equipment) {
    const breakdownsScore = this.calculateBreakdownsScore(equipment);
    const maintenanceScore = this.calculateMaintenanceScore(equipment);
    const inspectionScore = this.calculateInspectionScore(equipment);
    const operatingScore = this.calculateOperatingScore(equipment);
    
    const total = breakdownsScore + maintenanceScore + inspectionScore + operatingScore;
    
    return {
      total: Math.round(total),
      breakdown: {
        breakdowns: Math.round(breakdownsScore),
        maintenance: Math.round(maintenanceScore),
        inspection: Math.round(inspectionScore),
        operating: Math.round(operatingScore)
      }
    };
  }

  calculateBreakdownsScore(equipment) {
    const breakdowns = equipment.breakdownCount || 0;
    const maxPoints = this.weights.breakdowns * 100;
    
    if (breakdowns === 0) return maxPoints;
    if (breakdowns >= 10) return 0;
    
    return maxPoints * (1 - (breakdowns / 10));
  }

  calculateMaintenanceScore(equipment) {
    const lastMaintenance = equipment.lastMaintenanceDate;
    const maxPoints = this.weights.lastMaintenance * 100;
    
    if (!lastMaintenance) return 0;
    
    const daysSince = this.getDaysSince(lastMaintenance);
    const recommendedInterval = equipment.maintenanceInterval || 30;
    
    if (daysSince <= recommendedInterval) return maxPoints;
    if (daysSince >= recommendedInterval * 3) return 0;
    
    const factor = 1 - ((daysSince - recommendedInterval) / (recommendedInterval * 2));
    return maxPoints * Math.max(0, factor);
  }

  calculateInspectionScore(equipment) {
    const lastInspection = equipment.lastInspectionResult;
    const maxPoints = this.weights.inspectionResults * 100;
    
    if (!lastInspection) return maxPoints * 0.5;
    
    const resultMap = {
      'Pass': 1.0,
      'Pass with Notes': 0.7,
      'Fail - Needs Repair': 0.3,
      'Critical': 0
    };
    
    return maxPoints * (resultMap[lastInspection] || 0.5);
  }

  calculateOperatingScore(equipment) {
    const hours = equipment.operatingHours || 0;
    const maxPoints = this.weights.operatingHours * 100;
    const maxRecommended = equipment.maxOperatingHours || 8760;
    
    const optimalMax = maxRecommended * 0.8;
    
    if (hours <= optimalMax) {
      return maxPoints;
    } else if (hours >= maxRecommended * 1.2) {
      return 0;
    } else {
      const factor = 1 - ((hours - optimalMax) / (maxRecommended * 0.4));
      return maxPoints * Math.max(0, factor);
    }
  }

  getDaysSince(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getHealthCategory(score) {
    if (score >= 90) return { name: 'Excellent', color: '#10b981', icon: '🟢' };
    if (score >= 75) return { name: 'Good', color: '#06b6d4', icon: '🔵' };
    if (score >= 60) return { name: 'Fair', color: '#f59e0b', icon: '🟡' };
    if (score >= 40) return { name: 'Poor', color: '#f97316', icon: '🟠' };
    return { name: 'Critical', color: '#ef4444', icon: '🔴' };
  }
}

const healthEngine = new HealthScoreEngine();

// D3 Visualization Functions
function createHealthGauge(containerId, score, width = 200, height = 200) {
  const container = d3.select(`#${containerId}`);
  container.selectAll('*').remove();
  
  const svg = container.append('svg')
    .attr('width', width)
    .attr('height', height);
  
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - 20;
  
  const backgroundArc = d3.arc()
    .innerRadius(radius * 0.7)
    .outerRadius(radius)
    .startAngle(-Math.PI / 2)
    .endAngle(Math.PI / 2);
  
  svg.append('path')
    .attr('d', backgroundArc)
    .attr('transform', `translate(${centerX}, ${centerY})`)
    .attr('fill', 'rgba(255, 255, 255, 0.1)');
  
  const scoreAngle = -Math.PI / 2 + (score / 100) * Math.PI;
  const scoreArc = d3.arc()
    .innerRadius(radius * 0.7)
    .outerRadius(radius)
    .startAngle(-Math.PI / 2)
    .endAngle(scoreAngle);
  
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  
  svg.append('path')
    .attr('d', scoreArc)
    .attr('transform', `translate(${centerX}, ${centerY})`)
    .attr('fill', color)
    .style('filter', `drop-shadow(0 0 10px ${color})`);
  
  svg.append('text')
    .attr('x', centerX)
    .attr('y', centerY)
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'middle')
    .attr('font-size', '48px')
    .attr('font-weight', '900')
    .attr('fill', color)
    .text(score);
  
  svg.append('text')
    .attr('x', centerX)
    .attr('y', centerY + 30)
    .attr('text-anchor', 'middle')
    .attr('font-size', '14px')
    .attr('fill', '#94a3b8')
    .text('Health Score');
}

function createHealthBarChart(containerId, breakdownScores) {
  const container = d3.select(`#${containerId}`);
  container.selectAll('*').remove();
  
  const margin = { top: 40, right: 20, bottom: 60, left: 60 };
  const width = 500 - margin.left - margin.right;
  const height = 300 - margin.top - margin.bottom;
  
  const svg = container.append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .append('g')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);
  
  const data = [
    { label: 'Breakdowns', value: breakdownScores.breakdowns, max: 35, color: '#ef4444' },
    { label: 'Maintenance', value: breakdownScores.maintenance, max: 25, color: '#06b6d4' },
    { label: 'Inspection', value: breakdownScores.inspection, max: 25, color: '#10b981' },
    { label: 'Operating', value: breakdownScores.operating, max: 15, color: '#f59e0b' }
  ];
  
  const x = d3.scaleBand()
    .domain(data.map(d => d.label))
    .range([0, width])
    .padding(0.3);
  
  const y = d3.scaleLinear()
    .domain([0, Math.max(...data.map(d => d.max))])
    .range([height, 0]);
  
  svg.selectAll('.bar')
    .data(data)
    .enter()
    .append('rect')
    .attr('x', d => x(d.label))
    .attr('y', height)
    .attr('width', x.bandwidth())
    .attr('height', 0)
    .attr('fill', d => d.color)
    .attr('rx', 8)
    .style('filter', d => `drop-shadow(0 4px 10px ${d.color}80)`)
    .transition()
    .duration(1000)
    .attr('y', d => y(d.value))
    .attr('height', d => height - y(d.value));
  
  svg.selectAll('.value')
    .data(data)
    .enter()
    .append('text')
    .attr('x', d => x(d.label) + x.bandwidth() / 2)
    .attr('y', d => y(d.value) - 10)
    .attr('text-anchor', 'middle')
    .attr('fill', '#fff')
    .attr('font-weight', 'bold')
    .attr('font-size', '14px')
    .text(d => `${Math.round(d.value)}/${d.max}`);
  
  svg.append('g')
    .attr('transform', `translate(0, ${height})`)
    .call(d3.axisBottom(x))
    .selectAll('text')
    .attr('fill', '#94a3b8')
    .attr('font-size', '12px');
  
  svg.append('g')
    .call(d3.axisLeft(y).ticks(5))
    .selectAll('text')
    .attr('fill', '#94a3b8');
}

window.HealthScoreSystem = {
  engine: healthEngine,
  createGauge: createHealthGauge,
  createBarChart: createHealthBarChart
};
