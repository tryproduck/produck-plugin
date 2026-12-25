const LINES = {
  id: "produck",
  methods: {},
  events: {
    line: {
      schema: {
        type: "object",
        properties: { sessionID: { type: "string" }, message: { type: "string" } },
        required: ["sessionID", "message"],
      },
    },
  },
};

export default {
  id: "produck",
  setup(context) {
    return context.client.rpc(LINES).events.on("line", (event) => {
      context.ui.toast.show({ sessionID: event.data.sessionID, message: event.data.message });
    });
  },
};
