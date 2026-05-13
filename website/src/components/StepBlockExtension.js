import { Node, mergeAttributes } from '@tiptap/core'

export const StepBlock = Node.create({
  name: 'stepBlock',
  group: 'block',
  content: 'inline*',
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
})
