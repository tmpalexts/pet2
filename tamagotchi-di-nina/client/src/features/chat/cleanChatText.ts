/** Toglie eventuali didascalie tra asterischi rimaste nel testo della chat. */
export function cleanChatText(text: string): string {
  return text.replace(/\*[^*\n]{1,40}\*/g, "").replace(/\*\*/g, "").replace(/[ \t]{2,}/g, " ").trim();
}
