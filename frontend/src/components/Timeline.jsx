import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './Timeline.css';

export default function Timeline({ timeline }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !timeline || !timeline.merge_base_date) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const container = svgRef.current.parentElement;
    const width = container.clientWidth || 600;
    const height = 200;
    const margin = { top: 30, right: 30, bottom: 30, left: 30 };

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const srcCommits = (timeline.source_commits || []).slice(0, 10);
    const tgtCommits = (timeline.target_commits || []).slice(0, 10);
    const allDates = [
      ...srcCommits.map(c => new Date(c.date)),
      ...tgtCommits.map(c => new Date(c.date)),
      new Date(timeline.merge_base_date),
    ].filter(d => !isNaN(d));

    if (allDates.length === 0) return;

    const x = d3.scaleTime()
      .domain(d3.extent(allDates))
      .range([margin.left, width - margin.right]);

    // Title
    svg.append('text')
      .attr('x', 12).attr('y', 16)
      .attr('fill', '#8892b0')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .attr('letter-spacing', '1px')
      .text(`BRANCH DIVERGENCE — ${timeline.divergence_days} DAYS`);

    const sourceY = 70;
    const targetY = 140;

    // Center line from merge base
    const mbX = x(new Date(timeline.merge_base_date));
    svg.append('line')
      .attr('x1', mbX).attr('y1', sourceY)
      .attr('x2', mbX).attr('y2', targetY)
      .attr('stroke', '#7b61ff').attr('stroke-width', 2).attr('stroke-dasharray', '4,4');

    // Source branch line
    svg.append('line')
      .attr('x1', mbX).attr('y1', sourceY)
      .attr('x2', width - margin.right).attr('y2', sourceY)
      .attr('stroke', '#00d4ff').attr('stroke-width', 2).attr('opacity', 0.5);

    // Target branch line
    svg.append('line')
      .attr('x1', mbX).attr('y1', targetY)
      .attr('x2', width - margin.right).attr('y2', targetY)
      .attr('stroke', '#ff6b35').attr('stroke-width', 2).attr('opacity', 0.5);

    // Merge base dot
    svg.append('circle')
      .attr('cx', mbX).attr('cy', (sourceY + targetY) / 2)
      .attr('r', 6).attr('fill', '#7b61ff')
      .append('title').text('Merge base');

    svg.append('text')
      .attr('x', mbX).attr('y', (sourceY + targetY) / 2 + 20)
      .attr('text-anchor', 'middle')
      .attr('fill', '#7b61ff')
      .attr('font-size', '9px')
      .attr('font-weight', '600')
      .text('merge-base');

    // Source commits
    srcCommits.forEach((c, i) => {
      const cx = x(new Date(c.date));
      if (isNaN(cx)) return;
      const dot = svg.append('circle')
        .attr('cx', cx).attr('cy', sourceY)
        .attr('r', 0).attr('fill', '#00d4ff').attr('cursor', 'pointer');

      dot.transition().delay(i * 80).duration(400).attr('r', 4);

      dot.append('title').text(`${c.hash}: ${c.message} (${c.author})`);
    });

    // Target commits
    tgtCommits.forEach((c, i) => {
      const cx = x(new Date(c.date));
      if (isNaN(cx)) return;
      const dot = svg.append('circle')
        .attr('cx', cx).attr('cy', targetY)
        .attr('r', 0).attr('fill', '#ff6b35').attr('cursor', 'pointer');

      dot.transition().delay(i * 80).duration(400).attr('r', 4);

      dot.append('title').text(`${c.hash}: ${c.message} (${c.author})`);
    });

    // Labels
    svg.append('text')
      .attr('x', width - margin.right + 4).attr('y', sourceY + 4)
      .attr('fill', '#00d4ff').attr('font-size', '10px').attr('font-weight', '600')
      .text('SRC');

    svg.append('text')
      .attr('x', width - margin.right + 4).attr('y', targetY + 4)
      .attr('fill', '#ff6b35').attr('font-size', '10px').attr('font-weight', '600')
      .text('TGT');

  }, [timeline]);

  if (!timeline || !timeline.merge_base_date) {
    return null;
  }

  return (
    <div className="timeline glass-card" id="timeline-panel">
      <svg ref={svgRef}></svg>
    </div>
  );
}
