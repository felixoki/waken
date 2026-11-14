let handled = -1;

export const replies = {
  handle: (event: KeyboardEvent) => {
    handled = event.timeStamp;
  },
  handled: (time: number) => time === handled,
};
