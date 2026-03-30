import {
    Component, Input, Output, EventEmitter,
    OnChanges, AfterViewInit, ElementRef, ViewChild, HostListener
} from '@angular/core';
import * as d3 from 'd3';
import { TreeYear } from '../../models/tree.model';

interface TreeNode {
    name: string;
    children?: TreeNode[];
    _children?: TreeNode[];
    type: 'root' | 'year' | 'month' | 'day' | 'expense';
    dateValue?: string;
    id?: number;
    amount?: number;
    isDeleted?: boolean;
}

type HierarchyNode = d3.HierarchyNode<TreeNode> & { 
    x: number; 
    y: number; 
    id?: number; 
    _children?: HierarchyNode[] | null;
    uid?: number;
    x0?: number;
    y0?: number;
};

@Component({
    selector: 'app-tree-view',
    standalone: false,
    templateUrl: './tree-view.component.html',
    styleUrls: ['./tree-view.component.scss']
})
export class TreeViewComponent implements OnChanges, AfterViewInit {
    @Input() treeData: TreeYear[] = [];
    @Input() selectedDate: string | null = null;
    @Output() dateSelected = new EventEmitter<string>();

    @ViewChild('treeContainer', { static: true }) containerRef!: ElementRef<HTMLDivElement>;

    private initialized = false;
    private nodeIdCounter = 0;
    private svg: any;
    private g: any;
    private root: any;
    private treeLayout: any;
    private zoom: any;
    private isMobile = false;

    @HostListener('window:resize')
    onResize() {
        if (this.initialized) {
            this.isMobile = window.innerWidth < 768;
            this.render();
        }
    }

    ngAfterViewInit() {
        this.initialized = true;
        this.isMobile = window.innerWidth < 768;
        this.render();
    }

    ngOnChanges() {
        if (this.initialized) this.render();
    }

    private render() {
        const container = this.containerRef.nativeElement;
        container.innerHTML = '';
        
        if (!this.treeData.length) {
            return;
        }
        
        this.nodeIdCounter = 0;
        const rootData = this.buildTree();
        
        this.drawD3Tree(container, rootData);
    }

    private buildTree(): TreeNode {
        return {
            name: 'All Expenses',
            type: 'root',
            children: this.treeData.map(y => ({
                name: String(y.year),
                type: 'year' as const,
                children: y.months.map(m => ({
                    name: m.month,
                    type: 'month' as const,
                    children: m.days.map(d => ({
                        name: d.date,
                        type: 'day' as const,
                        dateValue: d.date,
                        children: d.expenses.map(e => ({
                            name: e.isDeleted ? `${e.reason} [DELETED]` : e.reason,
                            type: 'expense' as const,
                            id: e.id,
                            amount: e.amount,
                            isDeleted: e.isDeleted
                        }))
                    }))
                }))
            }))
        };
    }

    private drawD3Tree(container: HTMLElement, rootData: TreeNode) {
        const width = Math.max(container.clientWidth || 360, 360);
        const nodeSpacing = this.isMobile ? 40 : 34;
        const horizontalSpacing = this.isMobile ? 140 : 200;
        const margin = { top: 40, left: this.isMobile ? 80 : 120, right: 40, bottom: 40 };
        let uid = 0;

        this.root = d3.hierarchy<TreeNode>(rootData) as HierarchyNode;

        // Store initial positions
        this.root.x0 = 0;
        this.root.y0 = 0;

        // Collapse all children initially
        this.root.each((n: any) => {
            if (n.children) { 
                n._children = n.children; 
                n.children = null; 
            }
        });
        
        // Expand root
        if (this.root._children) { 
            this.root.children = this.root._children; 
            this.root._children = null; 
        }
        
        // Auto-expand to current date or selected date
        const targetDate = this.selectedDate || this.getCurrentDateString();
        this.expandToDate(this.root, targetDate);

        // Create SVG with zoom capability
        this.svg = d3.select(container)
            .append('svg')
            .attr('width', '100%')
            .attr('height', 600)
            .style('overflow', 'visible')
            .style('background', 'transparent');

        // Add zoom behavior
        this.zoom = d3.zoom()
            .scaleExtent([0.3, 3])
            .on('zoom', (event: any) => {
                this.g.attr('transform', event.transform);
            });

        this.svg.call(this.zoom);

        // Add gradient definitions
        const defs = this.svg.append('defs');
        
        // Gradient for links
        const gradient = defs.append('linearGradient')
            .attr('id', 'link-gradient')
            .attr('gradientUnits', 'userSpaceOnUse');
        
        gradient.append('stop')
            .attr('offset', '0%')
            .attr('stop-color', '#6C63FF')
            .attr('stop-opacity', 0.4);
        
        gradient.append('stop')
            .attr('offset', '100%')
            .attr('stop-color', '#FF6584')
            .attr('stop-opacity', 0.2);

        // Glow filter for nodes
        const filter = defs.append('filter')
            .attr('id', 'glow')
            .attr('x', '-50%')
            .attr('y', '-50%')
            .attr('width', '200%')
            .attr('height', '200%');
        
        filter.append('feGaussianBlur')
            .attr('stdDeviation', '3')
            .attr('result', 'coloredBlur');
        
        const feMerge = filter.append('feMerge');
        feMerge.append('feMergeNode').attr('in', 'coloredBlur');
        feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

        this.g = this.svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        this.treeLayout = d3.tree<TreeNode>()
            .nodeSize([nodeSpacing, horizontalSpacing])
            .separation((a: any, b: any) => {
                return a.parent === b.parent ? 1 : 1.2;
            });

        const update = (source: HierarchyNode) => {
            const duration = 500;
            
            this.treeLayout(this.root);
            const nodes = this.root.descendants() as HierarchyNode[];
            const links = this.root.links() as Array<d3.HierarchyLink<TreeNode>>;

            // Assign unique IDs
            nodes.forEach((n: any) => { 
                if (!n.uid) n.uid = ++uid; 
            });

            // Adjust SVG height dynamically
            const minY = Math.min(...nodes.map((n: any) => n.x));
            const maxY = Math.max(...nodes.map((n: any) => n.x));
            const maxX = Math.max(...nodes.map((n: any) => n.y));
            
            const height = Math.max(600, maxY - minY + margin.top + margin.bottom + 100);
            this.svg.attr('height', height);

            // Center the tree if needed
            if (nodes.length > 0) {
                const centerOffset = -minY + margin.top;
                this.g.attr('transform', `translate(${margin.left},${centerOffset})`);
            }

            // ── Links with smooth curves ─────────────────────────
            const link = this.g.selectAll('path.link')
                .data(links, (d: any) => (d.target as any).uid);

            const linkEnter = link.enter()
                .insert('path', 'g')
                .attr('class', 'link')
                .attr('fill', 'none')
                .attr('stroke', (d: any) => {
                    if (d.target.data.isDeleted) return 'rgba(255, 101, 132, 0.2)';
                    return 'url(#link-gradient)';
                })
                .attr('stroke-width', 2)
                .attr('stroke-dasharray', (d: any) => d.target.data.isDeleted ? '5,5' : 'none')
                .attr('d', () => {
                    const o = { x: source.x0 || source.x, y: source.y0 || source.y };
                    return this.diagonal(o, o);
                })
                .style('opacity', 0);

            linkEnter.merge(link as any)
                .transition()
                .duration(duration)
                .style('opacity', 1)
                .attr('d', (d: any) => this.diagonal(d.source, d.target))
                .attr('stroke-width', (d: any) => {
                    if (d.target.data.type === 'expense') return 1.5;
                    return 2;
                });

            link.exit()
                .transition()
                .duration(duration / 2)
                .style('opacity', 0)
                .attr('d', () => {
                    const o = { x: source.x, y: source.y };
                    return this.diagonal(o, o);
                })
                .remove();

            // ── Nodes with enhanced interactivity ────────────────
            const node = this.g.selectAll('g.node')
                .data(nodes, (d: any) => d.uid);

            const nodeEnter = node.enter()
                .append('g')
                .attr('class', (d: any) => `node node-${d.data.type}`)
                .attr('transform', () => `translate(${source.y0 || source.y},${source.x0 || source.x})`)
                .style('opacity', 0)
                .style('cursor', 'pointer');

            // Add interactive circle with glow effect
            nodeEnter.append('circle')
                .attr('class', 'node-circle')
                .attr('r', 1e-6)
                .attr('fill', (d: any) => this.getNodeFill(d))
                .attr('stroke', (d: any) => this.getNodeStroke(d))
                .attr('stroke-width', 2.5)
                .style('filter', (d: any) => {
                    if (d.data.type === 'day' && d.data.dateValue === this.selectedDate) {
                        return 'url(#glow)';
                    }
                    return 'none';
                });

            // Add expand/collapse indicator
            nodeEnter.append('circle')
                .attr('class', 'expand-indicator')
                .attr('r', 0)
                .attr('fill', '#1A1A2E')
                .attr('stroke', '#6C63FF')
                .attr('stroke-width', 2)
                .style('opacity', 0);

            nodeEnter.append('text')
                .attr('class', 'expand-icon')
                .attr('text-anchor', 'middle')
                .attr('dy', '0.35em')
                .attr('fill', '#6C63FF')
                .attr('font-size', '10px')
                .attr('font-weight', 'bold')
                .style('opacity', 0)
                .style('pointer-events', 'none')
                .text((d: any) => d._children ? '+' : d.children ? '−' : '');

            // Add node labels with better formatting
            const labelGroup = nodeEnter.append('g')
                .attr('class', 'label-group');

            const self = this; // Store reference to component context

            labelGroup.append('text')
                .attr('class', 'node-label')
                .attr('dy', '0.35em')
                .attr('x', (d: any) => (d.children || d._children) ? -16 : 16)
                .attr('text-anchor', (d: any) => (d.children || d._children) ? 'end' : 'start')
                .style('opacity', 0)
                .each((d: any, i: number, nodes: any[]) => {
                    const text = d3.select(nodes[i]);
                    
                    if (d.data.type === 'expense') {
                        // Amount
                        text.append('tspan')
                            .attr('class', 'expense-amount')
                            .attr('fill', d.data.isDeleted ? 'rgba(108, 99, 255, 0.4)' : '#6C63FF')
                            .attr('font-weight', '700')
                            .attr('font-size', self.isMobile ? '10px' : '12px')
                            .text(`₹${d.data.amount || 0}`);
                        
                        // Reason
                        text.append('tspan')
                            .attr('class', 'expense-reason')
                            .attr('dx', '6')
                            .attr('fill', d.data.isDeleted ? 'rgba(224, 224, 255, 0.3)' : '#E0E0FF')
                            .attr('font-size', self.isMobile ? '9px' : '11px')
                            .text(d.data.name);
                        
                        if (d.data.isDeleted) {
                            text.style('text-decoration', 'line-through');
                        }
                    } else {
                        text.text(d.data.name === 'All Expenses' ? '' : d.data.name)
                            .attr('fill', (d: any) => {
                                if (d.data.dateValue === self.selectedDate) return '#FF6584';
                                if (d.data.type === 'year') return '#6C63FF';
                                if (d.data.type === 'month') return '#8B84FF';
                                if (d.data.type === 'day') return '#43D9AD';
                                return '#E0E0FF';
                            })
                            .attr('font-size', (d: any) => {
                                if (self.isMobile) {
                                    return d.data.type === 'expense' ? '9px' : '11px';
                                }
                                return d.data.type === 'expense' ? '11px' : '13px';
                            })
                            .attr('font-weight', (d: any) => {
                                return ['year', 'month'].includes(d.data.type) ? '600' : '400';
                            });
                    }
                });

            // Add tooltip on hover
            nodeEnter.append('title')
                .text((d: any) => {
                    if (d.data.type === 'expense') {
                        return `${d.data.name}\nAmount: ₹${d.data.amount}${d.data.isDeleted ? '\n[DELETED]' : ''}`;
                    }
                    return d.data.name;
                });

            // Click handler with smooth animation
            nodeEnter.on('click', (_event: MouseEvent, d: any) => {
                _event.stopPropagation();
                
                if (d.data.type === 'day' && d.data.dateValue) {
                    this.dateSelected.emit(d.data.dateValue);
                }
                
                if (d._children || d.children) {
                    if (d._children) { 
                        d.children = d._children; 
                        d._children = null; 
                    } else if (d.children) { 
                        d._children = d.children; 
                        d.children = null; 
                    }
                    update(d);
                }
            });

            // Hover effects
            nodeEnter.on('mouseenter', (_event: MouseEvent, d: any) => {
                d3.select(_event.currentTarget as any).select('.node-circle')
                    .transition()
                    .duration(200)
                    .attr('r', this.getNodeRadius(d) * 1.3)
                    .attr('stroke-width', 3.5);
                
                d3.select(_event.currentTarget as any).select('.node-label')
                    .transition()
                    .duration(200)
                    .style('font-weight', '700');
            })
            .on('mouseleave', (_event: MouseEvent, d: any) => {
                d3.select(_event.currentTarget as any).select('.node-circle')
                    .transition()
                    .duration(200)
                    .attr('r', this.getNodeRadius(d))
                    .attr('stroke-width', 2.5);
                
                d3.select(_event.currentTarget as any).select('.node-label')
                    .transition()
                    .duration(200)
                    .style('font-weight', (d: any) => {
                        return ['year', 'month'].includes(d.data.type) ? '600' : '400';
                    });
            });

            // Merge and update existing nodes
            const nodeUpdate = nodeEnter.merge(node as any);

            nodeUpdate.transition()
                .duration(duration)
                .attr('transform', (d: any) => `translate(${d.y},${d.x})`)
                .style('opacity', 1);

            nodeUpdate.select('.node-circle')
                .transition()
                .duration(duration)
                .attr('r', (d: any) => this.getNodeRadius(d))
                .attr('fill', (d: any) => this.getNodeFill(d))
                .attr('stroke', (d: any) => this.getNodeStroke(d))
                .style('filter', (d: any) => {
                    if (d.data.type === 'day' && d.data.dateValue === this.selectedDate) {
                        return 'url(#glow)';
                    }
                    return 'none';
                });

            nodeUpdate.select('.expand-indicator')
                .transition()
                .duration(duration)
                .attr('r', (d: any) => (d._children || d.children) ? 8 : 0)
                .style('opacity', (d: any) => (d._children || d.children) ? 1 : 0);

            nodeUpdate.select('.expand-icon')
                .transition()
                .duration(duration)
                .style('opacity', (d: any) => (d._children || d.children) ? 1 : 0)
                .text((d: any) => d._children ? '+' : d.children ? '−' : '');

            nodeUpdate.select('.node-label')
                .transition()
                .duration(duration)
                .style('opacity', 1);

            // Remove exiting nodes
            const nodeExit = node.exit()
                .transition()
                .duration(duration / 2)
                .attr('transform', () => `translate(${source.y},${source.x})`)
                .style('opacity', 0)
                .remove();

            nodeExit.select('.node-circle')
                .attr('r', 1e-6);

            nodeExit.select('.node-label')
                .style('opacity', 0);

            // Store old positions for transition
            nodes.forEach((d: any) => {
                d.x0 = d.x;
                d.y0 = d.y;
            });
        };

        update(this.root);

        // Add reset zoom button
        this.addZoomControls(container);
    }

    private diagonal(s: { x: number, y: number }, t: { x: number, y: number }): string {
        const path = `M ${s.y} ${s.x}
                      C ${(s.y + t.y) / 2} ${s.x},
                        ${(s.y + t.y) / 2} ${t.x},
                        ${t.y} ${t.x}`;
        return path;
    }

    private getNodeRadius(d: any): number {
        const baseSize = this.isMobile ? 5 : 7;
        switch (d.data.type) {
            case 'root': return baseSize + 2;
            case 'year': return baseSize + 1;
            case 'month': return baseSize;
            case 'day': return baseSize - 1;
            case 'expense': return baseSize - 2;
            default: return baseSize;
        }
    }

    private getNodeFill(d: any): string {
        if (d.data.isDeleted) return 'rgba(255, 101, 132, 0.2)';
        
        const map: Record<string, string> = {
            root: '#6C63FF',
            year: '#6C63FF',
            month: '#8B84FF',
            day: d.data.dateValue === this.selectedDate ? '#FF6584' : '#43D9AD',
            expense: '#43D9AD'
        };
        return map[d.data.type] ?? '#888';
    }

    private getNodeStroke(d: any): string {
        if (d.data.isDeleted) return 'rgba(255, 101, 132, 0.4)';
        
        if (d.data.type === 'day' && d.data.dateValue === this.selectedDate) {
            return '#FF6584';
        }
        return '#0F0F1A';
    }

    private addZoomControls(container: HTMLElement) {
        const controls = d3.select(container)
            .append('div')
            .attr('class', 'zoom-controls')
            .style('position', 'absolute')
            .style('top', '10px')
            .style('right', '10px')
            .style('display', 'flex')
            .style('gap', '8px')
            .style('z-index', '10');

        // Zoom in button
        controls.append('button')
            .attr('class', 'zoom-btn')
            .html('➕')
            .on('click', () => {
                this.svg.transition().duration(300).call(
                    this.zoom.scaleBy, 1.3
                );
            });

        // Zoom out button
        controls.append('button')
            .attr('class', 'zoom-btn')
            .html('➖')
            .on('click', () => {
                this.svg.transition().duration(300).call(
                    this.zoom.scaleBy, 0.7
                );
            });

        // Reset button
        controls.append('button')
            .attr('class', 'zoom-btn')
            .html('⟲')
            .on('click', () => {
                this.svg.transition().duration(500).call(
                    this.zoom.transform,
                    d3.zoomIdentity
                );
            });
    }

    private nodeColor(type: string): string {
        const map: Record<string, string> = {
            root: '#6C63FF', year: '#6C63FF', month: '#8B84FF', day: '#FF6584', expense: '#43D9AD'
        };
        return map[type] ?? '#888';
    }

    private getCurrentDateString(): string {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    }

    private expandToDate(root: HierarchyNode, targetDate: string) {
        if (!root.children) return;

        const [year, month, day] = targetDate.split('-');
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                           'July', 'August', 'September', 'October', 'November', 'December'];
        const targetMonthName = monthNames[parseInt(month) - 1];

        // Find and expand the target year
        const yearNode = root.children.find((n: any) => n.data.name === year) as any;
        if (yearNode && yearNode._children) {
            yearNode.children = yearNode._children;
            yearNode._children = null;

            // Find and expand the target month
            const monthNode = yearNode.children?.find((n: any) => n.data.name === targetMonthName) as any;
            if (monthNode && monthNode._children) {
                monthNode.children = monthNode._children;
                monthNode._children = null;

                // Find and expand the target day
                const dayNode = monthNode.children?.find((n: any) => n.data.dateValue === targetDate) as any;
                if (dayNode && dayNode._children) {
                    dayNode.children = dayNode._children;
                    dayNode._children = null;
                }
            }
        }
    }
}
