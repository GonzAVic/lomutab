import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, NodeViewContent, ReactNodeViewRenderer } from '@tiptap/react'
import React from 'react'

function StepBlockView({ node, getPos, editor }) {
  let stepNumber = 1
  if (editor?.state) {
    const myPos = typeof getPos === 'function' ? getPos() : -1
    editor.state.doc.descendants((n, pos) => {
      if (n.type.name === 'stepBlock' && pos < myPos) stepNumber++
    })
  }

  return (
    <NodeViewWrapper as="div">
      <div className="not-prose my-1 flex items-start gap-2">
        {/* Number */}
        <span
          contentEditable={false}
          className="shrink-0 font-bold text-primary select-none mt-0.5 w-5 text-right leading-snug"
        >
          {stepNumber}.
        </span>

        {/* Description + image */}
        <div className="flex-1 min-w-0">
          <NodeViewContent
            as="div"
            className="outline-none text-sm text-foreground min-h-[1.25rem]"
          />
          {node.attrs.src && (
            <img
              contentEditable={false}
              src={node.attrs.src}
              alt={`Step ${stepNumber}`}
              className="max-w-full rounded-md mt-2 border border-border"
              style={{ display: 'block' }}
            />
          )}
        </div>
      </div>
    </NodeViewWrapper>
  )
}

export const StepBlock = Node.create({
  name: 'stepBlock',
  group: 'block',
  content: 'inline*',
  draggable: true,
  isolating: true,

  addAttributes() {
    return {
      src: {
        default: null,
        renderHTML: () => ({}), // keep src out of the outer div's HTML attrs
      },
    }
  },

  parseHTML() {
    return [{
      tag: 'div[data-type="step-block"]',
      getAttrs: (el) => ({
        src: el.querySelector('.step-img')?.getAttribute('src') ?? null,
      }),
      contentElement: '.step-content',
    }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const attrs = mergeAttributes({ 'data-type': 'step-block' }, HTMLAttributes)
    const content = ['div', { class: 'step-content' }, 0]
    if (node.attrs.src) {
      return ['div', attrs, ['img', { src: node.attrs.src, class: 'step-img', alt: '' }], content]
    }
    return ['div', attrs, content]
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => {
        const { selection } = this.editor.state
        const { empty, $anchor } = selection
        if (!empty) return false
        if ($anchor.parent.type.name !== 'stepBlock') return false
        if ($anchor.parentOffset !== 0) return false
        if ($anchor.parent.content.size === 0) {
          return this.editor.commands.deleteNode('stepBlock')
        }
        return false
      },
      Delete: () => {
        const { selection } = this.editor.state
        const { empty, $anchor } = selection
        if (!empty) return false
        if ($anchor.parent.type.name !== 'stepBlock') return false
        if ($anchor.parent.content.size === 0) {
          return this.editor.commands.deleteNode('stepBlock')
        }
        return false
      },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(StepBlockView)
  },
})
