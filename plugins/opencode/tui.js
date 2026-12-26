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
      const { sessionID, message } = event.data;
      const linking = message.includes("/dashboard/link?");
      context.ui.toast.show({ sessionID, message, ...(linking ? { duration: 60_000 } : {}) });
    });
  },
};
