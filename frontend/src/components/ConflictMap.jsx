import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './ConflictMap.css';

export default function ConflictMap({ fileConflicts = [], onFileSelect }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || fileConflicts.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const container = svgRef.current.parentElement;
    const width = container.clientWidth || 500;
    const height = Math.max(300, fileConflicts.length * 18 + 60);

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const riskColor = d => {
      const s = d.risk_score || 0;
      if (s >= 75) return '#ff3366';
      if (s >= 50) return '#ff6b35';
      if (s >= 25) return '#ffb400';
      return '#00e676';
    };

    // Build treemap data
    const root = d3.hierarchy({ children: fileConflicts.map(f => ({
      ...f,
      name: f.file_path.split('/').pop(),
      fullPath: f.file_path,
      value: Math.max(f.risk_score, 10),
    }))}).sum(d => d.value);

    d3.treemap()
      .size([width - 20, height - 50])
      .padding(4)
      .round(true)(root);

    // Title
    svg.append('text')
      .attr('x', 12).attr('y', 20)
      .attr('fill', '#8892b0')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('letter-spacing', '1px')
      .text('CONFLICT MAP — FILE RISK DISTRIBUTION');

    const cells = svg.selectAll('.cell')
      .data(root.leaves())
      .join('g')
      .attr('class', 'cell')
      .attr('transform', d => `translate(${d.x0 + 10},${d.y0 + 35})`)
      .style('cursor', 'pointer')
      .on('click', (e, d) => onFileSelect && onFileSelect(d.data));

    // Rect
    cells.append('rect')
      .attr('width', d => Math.max(d.x1 - d.x0, 0))
      .attr('height', d => Math.max(d.y1 - d.y0, 0))
      .attr('rx', 4)
      .attr('fill', d => riskColor(d.data))
      .attr('fill-opacity', 0.15)
      .attr('stroke', d => riskColor(d.data))
      .attr('stroke-opacity', 0.5)
      .attr('stroke-width', 1.5)
      .transition()
      .duration(800)
      .attr('fill-opacity', 0.2);

    // Labels
    cells.each(function(d) {
      const w = d.x1 - d.x0;
      const h = d.y1 - d.y0;
      if (w < 50 || h < 24) return;

      d3.select(this).append('text')
        .attr('x', 8).attr('y', 16)
        .attr('fill', '#e8eaf6')
        .attr('font-size', w < 100 ? '9px' : '11px')
        .attr('font-weight', '500')
        .text(d.data.name.length > w/7 ? d.data.name.slice(0, Math.floor(w/7)) + '…' : d.data.name);

      if (h > 36) {
        d3.select(this).append('text')
          .attr('x', 8).attr('y', 30)
          .attr('fill', riskColor(d.data))
          .attr('font-size', '10px')
          .attr('font-weight', '700')
          .text(`${d.data.risk_score}`);
      }
    });

    // Hover effects
    cells.on('mouseenter', function(e, d) {
      d3.select(this).select('rect')
        .transition().duration(150)
        .attr('fill-opacity', 0.35)
        .attr('stroke-opacity', 1);
    }).on('mouseleave', function() {
      d3.select(this).select('rect')
        .transition().duration(150)
        .attr('fill-opacity', 0.2)
        .attr('stroke-opacity', 0.5);
    });

  }, [fileConflicts]);

  if (fileConflicts.length === 0) {
    return (
      <div className="conflict-map glass-card" id="conflict-map-panel">
        <div className="conflict-map-empty">
          <p>No conflict data to visualize</p>
        </div>
      </div>
    );
  }

  return (
    <div className="conflict-map glass-card" id="conflict-map-panel">
      <svg ref={svgRef}></svg>
    </div>
  );
}
