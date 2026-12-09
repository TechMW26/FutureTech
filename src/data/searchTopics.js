export const searchTopics = [
  {
    slug: 'ai-workflow-automation', title: 'AI workflow automation with clear limits',
    description: 'Plan AI assistants around useful tasks, trusted data and human review. Explore MW Futuretech’s approach through MIRA AI.',
    intro: 'A useful assistant should shorten a task, not add another inbox. Start with the work people repeat, decide what a model can suggest, and keep consequential actions under human control.',
    sections: [
      ['Start with one repeatable task', 'Map the inputs, the person responsible and the expected result. A support triage assistant, for example, can suggest a category and draft a reply while a team member checks the response before sending it. Define the current manual baseline before adding a model.'],
      ['Choose where AI belongs', 'Rules are a better fit for fixed policies, calculations and known FAQs. Use language models when a request needs interpretation or a draft. Connect only the information needed for that task, explain when an answer is uncertain and provide a route back to a person.'],
      ['Design the operating limits', 'Set request budgets, timeouts and permissions before release. Keep a small evaluation set of typical and difficult questions. Record failures without collecting unnecessary personal information. Compare accuracy, completion time and cost as the workflow changes.'],
    ], projects: ['mira'], checklist: ['A named task owner', 'A baseline and a test set', 'Human approval for external actions', 'Usage caps and a non-AI fallback'],
  },
  {
    slug: 'custom-software-development', title: 'Custom software built around the work',
    description: 'A practical guide to scoping custom business software, from user roles and workflows to a maintainable first release.',
    intro: 'Custom software earns its place when existing tools force a team to work around them. The starting point is the decision, handoff or record that needs to become easier to manage.',
    sections: [
      ['Define the smallest complete workflow', 'Describe a real journey from beginning to end. In an HR system this might be a leave request, a manager’s decision and the updated leave balance. A complete, narrow workflow is easier to test than a broad collection of disconnected screens.'],
      ['Make the data and permissions explicit', 'Agree on who may view, edit, approve and export each record. Define how duplicates, corrections and old records should be handled. Plan backups and ownership of the data alongside the interface, rather than waiting for launch.'],
      ['Leave room for the next team', 'Document the environments, release process and important business rules. Choose a few operational measures that show whether the software is helping: time spent completing the workflow, unresolved errors and support requests. Keep room in the release plan to act on those findings.'],
    ], projects: ['talio', 'canact'], checklist: ['Real user journeys', 'Clear access rules', 'Data migration and recovery', 'A maintenance and handover plan'],
  },
  {
    slug: 'web-application-development', title: 'Web applications people can actually use',
    description: 'Plan responsive web applications with accessible navigation, reliable forms and clear content, illustrated by MW Futuretech projects.',
    intro: 'A good web experience helps someone understand an offer and finish a task. Visual polish matters most when it supports readable content, fast feedback and a reliable next step.',
    sections: [
      ['Make the main journey obvious', 'Choose the task a visitor came to complete: understand a service, book a conversation or manage an account. Give that task a clear route. Keep labels descriptive, show what happens after a form is sent and explain validation errors next to the relevant field.'],
      ['Design for real devices and input methods', 'Build readable layouts for narrow phones, short landscape screens and desktop windows. Test keyboard focus, touch targets, reduced motion and text zoom. Images should reserve their space while loading, and content should remain understandable when an animation is unavailable.'],
      ['Measure the shipped experience', 'Check performance with realistic network conditions and field data when it becomes available. Track whether forms are accepted by the server, not merely whether a button was pressed. Keep essential content available as HTML so people and search crawlers can discover it.'],
    ], projects: ['dtps', 'canact'], checklist: ['A clear primary task', 'Keyboard and touch checks', 'Server-confirmed submissions', 'Readable HTML and reserved media space'],
  },
  {
    slug: 'iot-monitoring-dashboards', title: 'Connected device dashboards with context',
    description: 'Turn device readings into understandable monitoring: timestamps, sensor health, alert ownership and safe controls. Explore Algae Tree.',
    intro: 'A number on a dashboard needs context. People need to know where a reading came from, when it arrived and whether the device is working before they decide what to do next.',
    sections: [
      ['Separate device state from measurements', 'Show the reading and its unit beside the last update time. A sensor that has stopped reporting must not look like a healthy device with a steady value. Distinguish an offline connection, a failed sensor and an unusual environmental reading.'],
      ['Connect alerts to decisions', 'Agree on thresholds with the people responsible for the system. Every alert should say what changed, who should investigate and how it can be acknowledged. Avoid implying that a single reading establishes a long-term environmental outcome.'],
      ['Treat remote control as a separate permission', 'Monitoring and changing a device are different levels of access. Record control requests, show whether a command was acknowledged and define what happens when the network drops. Plan the physical system’s safe behaviour independently of the web interface.'],
    ], projects: ['algae'], checklist: ['Units and timestamps', 'Offline and sensor-fault states', 'Named alert owners', 'Acknowledged controls and an audit trail'],
  },
]
