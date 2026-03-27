import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './RiskScore.css';

export default function RiskScore({ score = 0, label = 'low' }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 220, height = 220;
    const radius = 90;
    const thickness = 14;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${width/2},${height/2})`);

    // Background arc
    const bgArc = d3.arc()
      .innerRadius(radius - thickness)
      .outerRadius(radius)
      .startAngle(-Math.PI * 0.75)
      .endAngle(Math.PI * 0.75)
      .cornerRadius(8);

    g.append('path')
      .attr('d', bgArc)
      .attr('fill', 'rgba(100, 120, 180, 0.1)');

    // Score arc with gradient
    const scoreAngle = -Math.PI * 0.75 + (score / 100) * Math.PI * 1.5;

    const defs = svg.append('defs');
    const gradient = defs.append('linearGradient')
      .attr('id', 'scoreGradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '100%');

    if (score >= 75) {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#ff6b35');
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#ff3366');
    } else if (score >= 50) {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#ffb400');
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#ff6b35');
    } else if (score >= 25) {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#00d4ff');
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#ffb400');
    } else {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#00e676');
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#00d4ff');
    }

    const scoreArc = d3.arc()
      .innerRadius(radius - thickness)
      .outerRadius(radius)
      .startAngle(-Math.PI * 0.75)
      .cornerRadius(8);

    const scorePath = g.append('path')
      .attr('fill', 'url(#scoreGradient)')
      .attr('filter', 'url(#glow)');

    // Glow filter
    const filter = defs.append('filter').attr('id', 'glow');
    filter.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'blur');
    filter.append('feMerge')
      .selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .join('feMergeNode')
      .attr('in', d => d);

    // Animate
    scorePath
      .transition()
      .duration(1500)
      .ease(d3.easeCubicOut)
      .attrTween('d', () => {
        const interp = d3.interpolate(-Math.PI * 0.75, scoreAngle);
        return t => scoreArc.endAngle(interp(t))();
      });

    // Center text
    const scoreText = g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-5')
      .attr('fill', '#e8eaf6')
      .attr('font-size', '42px')
      .attr('font-weight', '800')
      .attr('font-family', 'Inter, sans-serif')
      .text('0');

    scoreText.transition()
      .duration(1500)
      .ease(d3.easeCubicOut)
      .tween('text', () => {
        const interp = d3.interpolateRound(0, score);
        return t => scoreText.text(interp(t));
      });

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '22')
      .attr('fill', '#8892b0')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('text-transform', 'uppercase')
      .attr('letter-spacing', '2px')
      .text('RISK SCORE');

  }, [score]);

  return (
    <div className="risk-score glass-card" id="risk-score-panel">
      <div className="risk-score-header">
        <h3>Conflict Risk</h3>
        <span className={`badge badge-${label}`}>{label}</span>
      </div>
      <svg ref={svgRef} className="risk-gauge"></svg>
    </div>
  );
}
