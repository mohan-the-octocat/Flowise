import { useEffect, useState, useCallback, useRef, useContext } from 'react'
import ReactFlow, { Controls, Background, useNodesState, useEdgesState } from 'reactflow'
import 'reactflow/dist/style.css'
import '@/views/canvas/index.css'

import { useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

// material-ui
import { Toolbar, Box, AppBar } from '@mui/material'
import { useTheme } from '@mui/material/styles'

// project imports
import AgentFlowNode from './AgentFlowNode'
import AgentFlowEdge from './AgentFlowEdge'
import IterationNode from './IterationNode'
import MarketplaceCanvasHeader from '@/views/marketplaces/MarketplaceCanvasHeader'
import StickyNote from './StickyNote'
import EditNodeDialog from '@/views/agentflowsv2/EditNodeDialog'
import CanvasShortcutsPopover from '@/ui-component/dialog/CanvasShortcutsPopover'
import useCanvasKeyboardAuthoring from '@/hooks/useCanvasKeyboardAuthoring'
import useDocumentTitle from '@/hooks/useDocumentTitle'
import { flowContext } from '@/store/context/ReactFlowContext'

// icons
import { IconMagnetFilled, IconMagnetOff, IconArtboard, IconArtboardOff, IconKeyboard } from '@tabler/icons-react'

const nodeTypes = { agentFlow: AgentFlowNode, stickyNote: StickyNote, iteration: IterationNode }
const edgeTypes = { agentFlow: AgentFlowEdge }

// ==============================|| CANVAS ||============================== //

const MarketplaceCanvasV2 = () => {
    const theme = useTheme()
    const navigate = useNavigate()
    const customization = useSelector((state) => state.customization)

    const { state } = useLocation()
    const { flowData, name } = state

    useDocumentTitle('Marketplace Template', name)

    // ==============================|| ReactFlow ||============================== //

    const [nodes, setNodes, onNodesChange] = useNodesState()
    const [edges, setEdges, onEdgesChange] = useEdgesState()
    const [editNodeDialogOpen, setEditNodeDialogOpen] = useState(false)
    const [editNodeDialogProps, setEditNodeDialogProps] = useState({})
    const [isSnappingEnabled, setIsSnappingEnabled] = useState(false)
    const [isBackgroundEnabled, setIsBackgroundEnabled] = useState(true)
    const [shortcutsOpen, setShortcutsOpen] = useState(false)

    const reactFlowWrapper = useRef(null)
    const shortcutsButtonRef = useRef(null)
    const { setReactFlowInstance } = useContext(flowContext)

    // ==============================|| useEffect ||============================== //

    useEffect(() => {
        if (flowData) {
            const initialFlow = JSON.parse(flowData)
            setNodes(initialFlow.nodes || [])
            setEdges(initialFlow.edges || [])
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flowData])

    const onChatflowCopy = (flowData) => {
        const templateFlowData = JSON.stringify(flowData)
        navigate('/v2/agentcanvas', { state: { templateFlowData } })
    }

    // eslint-disable-next-line
    const onNodeDoubleClick = useCallback((event, node) => {
        if (!node || !node.data) return
        if (node.data.name === 'stickyNoteAgentflow') {
            // dont show dialog
        } else {
            const dialogProps = {
                data: node.data,
                inputParams: node.data.inputParams.filter((inputParam) => !inputParam.hidden),
                disabled: true
            }

            setEditNodeDialogProps(dialogProps)
            setEditNodeDialogOpen(true)
        }
    })

    const { politeAnnouncement } = useCanvasKeyboardAuthoring({
        containerRef: reactFlowWrapper,
        nodes,
        edges,
        canEdit: false,
        readOnly: true,
        isMarketplace: true,
        onEditNode: (node) => onNodeDoubleClick(null, node),
        onToggleShortcuts: () => setShortcutsOpen((prev) => !prev)
    })

    return (
        <>
            <Box>
                <AppBar
                    enableColorOnDark
                    position='fixed'
                    color='inherit'
                    elevation={1}
                    sx={{
                        bgcolor: theme.palette.background.default
                    }}
                >
                    <Toolbar>
                        <MarketplaceCanvasHeader
                            flowName={name}
                            flowData={JSON.parse(flowData)}
                            onChatflowCopy={(flowData) => onChatflowCopy(flowData)}
                        />
                    </Toolbar>
                </AppBar>
                <Box sx={{ pt: '70px', height: '100vh', width: '100%' }}>
                    <div className='reactflow-parent-wrapper'>
                        <div
                            className='reactflow-wrapper'
                            ref={reactFlowWrapper}
                            role='region'
                            aria-label='Marketplace template canvas (read-only)'
                        >
                            <div className='sr-only' role='status' aria-live='polite' aria-atomic='true'>
                                {politeAnnouncement}
                            </div>
                            <ReactFlow
                                nodes={nodes}
                                edges={edges}
                                onNodesChange={onNodesChange}
                                onEdgesChange={onEdgesChange}
                                onNodeDoubleClick={onNodeDoubleClick}
                                onInit={setReactFlowInstance}
                                nodesDraggable={false}
                                nodesConnectable={false}
                                deleteKeyCode={null}
                                nodeTypes={nodeTypes}
                                edgeTypes={edgeTypes}
                                fitView
                                minZoom={0.1}
                                snapGrid={[25, 25]}
                                snapToGrid={isSnappingEnabled}
                            >
                                <Controls
                                    className={customization.isDarkMode ? 'dark-mode-controls' : ''}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'row',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)'
                                    }}
                                >
                                    <button
                                        type='button'
                                        className='react-flow__controls-button react-flow__controls-interactive'
                                        onClick={() => {
                                            setIsSnappingEnabled(!isSnappingEnabled)
                                        }}
                                        title='Toggle snapping'
                                        aria-label='Toggle snapping'
                                        aria-pressed={isSnappingEnabled}
                                    >
                                        {isSnappingEnabled ? <IconMagnetFilled aria-hidden='true' /> : <IconMagnetOff aria-hidden='true' />}
                                    </button>
                                    <button
                                        type='button'
                                        className='react-flow__controls-button react-flow__controls-interactive'
                                        onClick={() => {
                                            setIsBackgroundEnabled(!isBackgroundEnabled)
                                        }}
                                        title='Toggle background'
                                        aria-label='Toggle background'
                                        aria-pressed={isBackgroundEnabled}
                                    >
                                        {isBackgroundEnabled ? <IconArtboard aria-hidden='true' /> : <IconArtboardOff aria-hidden='true' />}
                                    </button>
                                    <button
                                        ref={shortcutsButtonRef}
                                        type='button'
                                        className='react-flow__controls-button react-flow__controls-interactive'
                                        onClick={() => setShortcutsOpen((prev) => !prev)}
                                        title='Keyboard shortcuts (?)'
                                        aria-label='Keyboard shortcuts'
                                        aria-expanded={shortcutsOpen}
                                    >
                                        <IconKeyboard aria-hidden='true' />
                                    </button>
                                </Controls>
                                {isBackgroundEnabled && <Background color='#aaa' gap={16} />}
                                <EditNodeDialog
                                    show={editNodeDialogOpen}
                                    dialogProps={editNodeDialogProps}
                                    onCancel={() => setEditNodeDialogOpen(false)}
                                />
                            </ReactFlow>
                            <CanvasShortcutsPopover
                                anchorEl={shortcutsButtonRef.current}
                                open={shortcutsOpen}
                                onClose={() => setShortcutsOpen(false)}
                            />
                        </div>
                    </div>
                </Box>
            </Box>
        </>
    )
}

export default MarketplaceCanvasV2
