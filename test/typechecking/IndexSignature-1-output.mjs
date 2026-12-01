
/**
 * @param {{[n: number]: string, length: number}} words
 */
function countWords(words) {
  if (!inspectType(words, {
    "type": "object",
    "properties": {
      "length": "number"
    },
    "indexSignatures": [
      {
        "type": "indexSignature",
        "indexType": "string",
        "indexParameters": [
          {
            "type": "parameter",
            "paramType": "number",
            "name": "n"
          }
        ]
      }
    ],
    "optional": false
  }, 'countWords', 'words')) {
    youCanAddABreakpointHere();
  }
  return words.length;
}
registerClass(countWords, 'countWords');
countWords({
  0: 'Hello',
  1: ' ',
  2: 'World',
  3: '!',
  length: 4
});
countWords(['Hello', ' ', 'World', '!']);
