import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './Heatmap.css';

export default function Heatmap({ fileConflicts = [] }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || fileConflicts.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Group files by directory
    const dirMap = {};
    fileConflicts.forEach(f => {
      const parts = f.file_path.split('/');
      const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
      const name = parts[parts.length - 1];
      if (!dirMap[dir]) dirMap[dir] = [];
      dirMap[dir].push({ ...f, name });
    });

    const dirs = Object.keys(dirMap).sort();
    const maxFilesPerDir = Math.max(...dirs.map(d => dirMap[d].length), 1);

    const cellSize = 32;
    const labelWidth = 150;
    const margin = { top: 35, right: 20, bottom: 20, left: labelWidth };
    const width = margin.left + maxFilesPerDir * (cellSize + 4) + margin.right;
    const height = margin.top + dirs.length * (cellSize + 4) + margin.bottom;

    svg.attr('viewBox', `0 0 ${Math.max(width, 300)} ${Math.max(height, 100)}`);

    // Title
    svg.append('text')
      .attr('x', 12).attr('y', 18)
      .attr('fill', '#8892b0')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('letter-spacing', '1px')
      .text('RISK HEATMAP');

    const colorScale = d3.scaleLinear()
      .domain([0, 25, 50, 75, 100])
      .range(['#0c1029', '#00e676', '#ffb400', '#ff6b35', '#ff3366']);

    dirs.forEach((dir, di) => {
      const y = margin.top + di * (cellSize + 4);

      // Dir label
      const displayDir = dir.length > 20 ? '…' + dir.slice(-18) : dir;
      svg.append('text')
        .attr('x', margin.left - 8).attr('y', y + cellSize / 2 + 4)
        .attr('text-anchor', 'end')
        .attr('fill', '#8892b0')
        .attr('font-size', '10px')
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(displayDir);

      // File cells
      dirMap[dir].forEach((file, fi) => {
        const x = margin.left + fi * (cellSize + 4);

        const cell = svg.append('g').attr('cursor', 'pointer');

        cell.append('rect')
          .attr('x', x).attr('y', y)
          .attr('width', cellSize).attr('height', cellSize)
          .attr('rx', 4)
          .attr('fill', colorScale(file.risk_score))
          .attr('fill-opacity', 0)
          .attr('stroke', colorScale(file.risk_score))
          .attr('stroke-opacity', 0.3)
          .attr('stroke-width', 1)
          .transition().delay(di * 60 + fi * 40).duration(500)
          .attr('fill-opacity', 0.7)
          .attr('stroke-opacity', 0.8);

        cell.append('text')
          .attr('x', x + cellSize / 2).attr('y', y + cellSize / 2 + 4)
          .attr('text-anchor', 'middle')
          .attr('fill', file.risk_score > 50 ? '#fff' : '#e8eaf6')
          .attr('font-size', '9px')
          .attr('font-weight', '700')
          .attr('opacity', 0)
          .text(file.risk_score)
          .transition().delay(di * 60 + fi * 40 + 300).duration(300)
          .attr('opacity', 1);

        cell.append('title')
          .text(`${file.file_path}: Risk ${file.risk_score}`);
      });
    });

  }, [fileConflicts]);

  if (fileConflicts.length === 0) return null;

  return (
    <div className="heatmap glass-card" id="heatmap-panel">
      <svg ref={svgRef}></svg>
    </div>
  );
}
