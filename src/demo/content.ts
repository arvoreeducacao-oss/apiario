import { Platform } from "react-native";

import type { RecentPage } from "@/data/types";
import { isTool, TOOL_ORDER, type ToolId, TOOLS } from "@/tools/tools";

export type DemoTone = "waiting" | "working" | "done";

export type DemoState = { label: string; tone: DemoTone };

export type DemoRow = {
  title: string;
  detail?: string;
  state?: DemoState;
  opens?: string;
};

export type DemoMessage = { from: string; text: string; mine?: boolean };

export type DemoAnswer = { label: string; result: string; state: DemoState };

export type DemoBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; title?: string; rows: readonly DemoRow[] }
  | { kind: "messages"; messages: readonly DemoMessage[] }
  | { kind: "question"; text: string; answers: readonly DemoAnswer[] }
  | { kind: "recorder"; opens: string }
  | { kind: "keyboards"; label: string };

export type DemoScreen = {
  title: string;
  blocks: readonly DemoBlock[];
  composer?: { placeholder: string; from: string; reply: string };
};

export type DemoTool = { home: string; screens: Readonly<Record<string, DemoScreen>> };

const WAITING: DemoState = { label: "Espera você", tone: "waiting" };
const WORKING: DemoState = { label: "Trabalhando", tone: "working" };
const DONE: DemoState = { label: "Pronto", tone: "done" };

const HIVE: DemoTool = {
  home: "chats",
  screens: {
    chats: {
      title: "Chats",
      blocks: [
        {
          kind: "list",
          rows: [
            {
              title: "Texto do convite",
              detail: "Qual das duas versões vai para o time?",
              state: WAITING,
              opens: "invite",
            },
            {
              title: "Relatório de dezembro",
              detail: "Passo 3 de 5: conferir os números",
              state: WORKING,
              opens: "report",
            },
            {
              title: "Página de ajuda",
              detail: "A página nova está publicada",
              state: DONE,
              opens: "help",
            },
          ],
        },
      ],
    },
    invite: {
      title: "Texto do convite",
      blocks: [
        {
          kind: "messages",
          messages: [
            { from: "Você", text: "Escreva o convite do encontro de janeiro.", mine: true },
            {
              from: "Hive",
              text: "Escrevi duas versões. A curta tem três linhas. A completa traz a pauta e o horário.",
            },
          ],
        },
        {
          kind: "question",
          text: "Qual das duas versões vai para o time?",
          answers: [
            {
              label: "A versão curta",
              result: "A versão curta seguiu para o time.",
              state: DONE,
            },
            {
              label: "A versão completa",
              result: "A versão completa seguiu para o time.",
              state: DONE,
            },
          ],
        },
      ],
    },
    report: {
      title: "Relatório de dezembro",
      blocks: [
        {
          kind: "list",
          title: "Plano",
          rows: [
            { title: "Reunir os números do mês", state: DONE },
            { title: "Comparar com novembro", state: DONE },
            { title: "Conferir os números", state: WORKING },
            { title: "Escrever o resumo" },
            { title: "Montar a página" },
          ],
        },
      ],
      composer: {
        placeholder: "Mande uma mensagem",
        from: "Hive",
        reply: "Anotado. Incluo isso no relatório antes de terminar.",
      },
    },
    help: {
      title: "Página de ajuda",
      blocks: [
        {
          kind: "messages",
          messages: [
            { from: "Você", text: "Atualize a página de ajuda com o horário novo.", mine: true },
            {
              from: "Hive",
              text: "A página está publicada com o horário novo, das 8h às 18h.",
            },
          ],
        },
      ],
      composer: {
        placeholder: "Mande uma mensagem",
        from: "Hive",
        reply: "Certo. Começo agora e aviso você quando terminar.",
      },
    },
  },
};

const POLEN: DemoTool = {
  home: "chats",
  screens: {
    chats: {
      title: "Conversas",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Nova conversa", detail: "Pergunte ou peça algo ao Pólen", opens: "new" },
            {
              title: "Resumo da semana",
              detail: "Salvar o resumo no Drive?",
              state: WAITING,
              opens: "week",
            },
            {
              title: "Ideias para a oficina",
              detail: "Cinco atividades de leitura em grupo",
              opens: "workshop",
            },
          ],
        },
      ],
    },
    new: {
      title: "Nova conversa",
      blocks: [{ kind: "text", text: "Como posso ajudar?" }],
      composer: {
        placeholder: "Escreva para o Pólen",
        from: "Pólen",
        reply:
          "Esta conversa é uma demonstração. Com a conta da empresa, eu respondo aqui, crio documentos e consulto as ferramentas da equipe.",
      },
    },
    week: {
      title: "Resumo da semana",
      blocks: [
        {
          kind: "messages",
          messages: [
            { from: "Você", text: "Resuma as reuniões desta semana.", mine: true },
            {
              from: "Pólen",
              text: "Foram três reuniões. A equipe fechou a data do encontro, escolheu o tema da oficina e deixou o orçamento para janeiro.",
            },
          ],
        },
        {
          kind: "question",
          text: "Posso salvar este resumo no Drive?",
          answers: [
            { label: "Salvar", result: "O resumo está no Drive.", state: DONE },
            {
              label: "Agora não",
              result: "O resumo fica só nesta conversa.",
              state: { label: "Respondido", tone: "done" },
            },
          ],
        },
      ],
      composer: {
        placeholder: "Escreva para o Pólen",
        from: "Pólen",
        reply: "Entendi. Ajusto o resumo com essa informação.",
      },
    },
    workshop: {
      title: "Ideias para a oficina",
      blocks: [
        {
          kind: "messages",
          messages: [
            {
              from: "Você",
              text: "Sugira atividades de leitura para um grupo de dez pessoas.",
              mine: true,
            },
            {
              from: "Pólen",
              text: "Uma opção é a leitura em voz alta, em que cada pessoa lê um trecho curto. Outra é a troca de livros: cada um traz um título e conta por que o escolheu.",
            },
          ],
        },
      ],
      composer: {
        placeholder: "Escreva para o Pólen",
        from: "Pólen",
        reply: "Boa ideia. Incluo essa atividade na lista.",
      },
    },
  },
};

const KEYBOARD: { rows: readonly DemoRow[]; settings: string } =
  Platform.OS === "android"
    ? {
        rows: [
          {
            title: "Ditado do ZumZum",
            detail: "Nas Configurações, ligue o Ditado do ZumZum na lista de teclados.",
          },
          {
            title: "Experimente",
            detail: "Toque no campo abaixo e troque para o Ditado do ZumZum no botão de teclados.",
          },
        ],
        settings: "Abrir as Configurações",
      }
    : {
        rows: [
          {
            title: "Teclado do ZumZum",
            detail: "Nos Ajustes, toque em Teclados e ligue o ZumZum.",
          },
          { title: "Acesso Total", detail: "Fica em Teclados, logo abaixo do ZumZum." },
          {
            title: "Experimente",
            detail:
              "Toque no campo abaixo, troque para o ZumZum no globo e toque no símbolo na direita da barra.",
          },
        ],
        settings: "Abrir os Ajustes",
      };

const ZUMZUM: DemoTool = {
  home: "meetings",
  screens: {
    meetings: {
      title: "Reuniões",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Gravar reunião", detail: "Grave uma conversa presencial", opens: "record" },
            { title: "Ditado", detail: "Escreva com a voz em qualquer app", opens: "dictation" },
            {
              title: "Reunião de produto",
              detail: "Ontem, 42 minutos",
              state: DONE,
              opens: "product",
            },
            {
              title: "Planejamento de janeiro",
              detail: "Segunda-feira, 28 minutos",
              state: DONE,
              opens: "planning",
            },
          ],
        },
      ],
    },
    record: {
      title: "Gravar reunião",
      blocks: [{ kind: "recorder", opens: "recorded" }],
    },
    dictation: {
      title: "Ditado",
      blocks: [
        { kind: "text", text: "O teclado do ZumZum escreve o que você fala, em qualquer app." },
        { kind: "list", title: "Para usar", rows: KEYBOARD.rows },
        { kind: "keyboards", label: KEYBOARD.settings },
      ],
      composer: {
        placeholder: "Dite aqui",
        from: "ZumZum",
        reply: "Com a sua conta, cada ditado fica guardado aqui, e só você vê.",
      },
    },
    recorded: {
      title: "Reunião gravada",
      blocks: [
        {
          kind: "text",
          text: "O resumo de uma gravação aparece aqui poucos minutos depois do fim da reunião.",
        },
        {
          kind: "list",
          title: "Próximos passos",
          rows: [
            { title: "Enviar a ata para a equipe", detail: "Marina, até sexta-feira" },
            { title: "Reservar a sala do encontro", detail: "Caio, até quinta-feira" },
          ],
        },
      ],
    },
    product: {
      title: "Reunião de produto",
      blocks: [
        {
          kind: "text",
          text: "A equipe revisou os pedidos do mês e escolheu a busca como prioridade de janeiro.",
        },
        {
          kind: "list",
          title: "Próximos passos",
          rows: [
            { title: "Desenhar a tela de busca", detail: "Marina, até 8 de janeiro" },
            { title: "Ouvir três escolas", detail: "Caio, até 12 de janeiro" },
          ],
        },
        {
          kind: "messages",
          messages: [
            { from: "Marina", text: "A busca apareceu em metade dos pedidos deste mês." },
            { from: "Caio", text: "Então ela vem primeiro. Eu converso com três escolas antes." },
          ],
        },
      ],
    },
    planning: {
      title: "Planejamento de janeiro",
      blocks: [
        {
          kind: "text",
          text: "O encontro da equipe ficou marcado para 20 de janeiro. O orçamento volta à pauta na próxima reunião.",
        },
        {
          kind: "list",
          title: "Próximos passos",
          rows: [{ title: "Mandar o convite", detail: "Lívia, até quarta-feira" }],
        },
      ],
    },
  },
};

const FAVO: DemoTool = {
  home: "today",
  screens: {
    today: {
      title: "Hoje",
      blocks: [
        {
          kind: "list",
          title: "Conversas",
          rows: [
            {
              title: "Escola Aurora",
              detail: "Podemos conversar na quinta-feira?",
              state: WAITING,
              opens: "aurora",
            },
            {
              title: "Escola Horizonte",
              detail: "Proposta enviada na terça-feira",
              state: { label: "Em proposta", tone: "working" },
              opens: "horizonte",
            },
          ],
        },
        {
          kind: "list",
          title: "Tarefas",
          rows: [
            {
              title: "Ligar para o Colégio Ipê",
              detail: "Hoje, às 15h",
              state: WAITING,
              opens: "ipe",
            },
          ],
        },
      ],
    },
    aurora: {
      title: "Escola Aurora",
      blocks: [
        {
          kind: "messages",
          messages: [
            { from: "Você", text: "Bom dia! Vocês conseguiram ver a proposta?", mine: true },
            { from: "Escola Aurora", text: "Vimos, sim. Podemos conversar na quinta-feira?" },
          ],
        },
      ],
      composer: {
        placeholder: "Responda à escola",
        from: "Escola Aurora",
        reply: "Combinado, obrigada!",
      },
    },
    horizonte: {
      title: "Escola Horizonte",
      blocks: [
        {
          kind: "list",
          title: "Negócio",
          rows: [
            { title: "Etapa", detail: "Proposta" },
            { title: "Alunos", detail: "320" },
            { title: "Próximo contato", detail: "6 de janeiro" },
          ],
        },
      ],
      composer: {
        placeholder: "Responda à escola",
        from: "Escola Horizonte",
        reply: "Recebemos a mensagem e respondemos ainda hoje.",
      },
    },
    ipe: {
      title: "Ligar para o Colégio Ipê",
      blocks: [
        { kind: "text", text: "A coordenação pediu para combinar a visita de janeiro." },
        {
          kind: "question",
          text: "Como terminou a ligação?",
          answers: [
            { label: "Visita marcada", result: "A visita está na agenda.", state: DONE },
            {
              label: "Ninguém atendeu",
              result: "A tarefa volta amanhã, às 10h.",
              state: { label: "Amanhã", tone: "working" },
            },
          ],
        },
      ],
    },
  },
};

const COLMEIA: DemoTool = {
  home: "me",
  screens: {
    me: {
      title: "Gente",
      blocks: [
        {
          kind: "list",
          title: "Para decidir",
          rows: [
            {
              title: "Férias da Marina Prado",
              detail: "De 4 a 18 de janeiro",
              state: WAITING,
              opens: "vacation",
            },
          ],
        },
        {
          kind: "list",
          title: "Equipe",
          rows: [
            { title: "Marina Prado", detail: "Design", opens: "marina" },
            { title: "Caio Nunes", detail: "Produto", opens: "caio" },
            { title: "Lívia Teles", detail: "Operações", opens: "livia" },
          ],
        },
      ],
    },
    vacation: {
      title: "Férias da Marina Prado",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Período", detail: "De 4 a 18 de janeiro, 15 dias" },
            { title: "Saldo depois do pedido", detail: "15 dias" },
          ],
        },
        {
          kind: "question",
          text: "Você aprova este pedido?",
          answers: [
            { label: "Aprovar", result: "As férias estão aprovadas.", state: DONE },
            {
              label: "Pedir outra data",
              result: "A Marina recebeu o seu pedido de outra data.",
              state: { label: "Outra data", tone: "working" },
            },
          ],
        },
      ],
    },
    marina: {
      title: "Marina Prado",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Área", detail: "Design" },
            { title: "Na empresa desde", detail: "Março de 2024" },
          ],
        },
      ],
    },
    caio: {
      title: "Caio Nunes",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Área", detail: "Produto" },
            { title: "Na empresa desde", detail: "Agosto de 2023" },
          ],
        },
      ],
    },
    livia: {
      title: "Lívia Teles",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Área", detail: "Operações" },
            { title: "Na empresa desde", detail: "Janeiro de 2025" },
          ],
        },
      ],
    },
  },
};

const PROPOLIS: DemoTool = {
  home: "requests",
  screens: {
    requests: {
      title: "Pedidos",
      blocks: [
        {
          kind: "list",
          rows: [
            {
              title: "Acesso ao painel de vendas",
              detail: "Pronto para você conferir",
              state: WAITING,
              opens: "access",
            },
            {
              title: "Filtro por data na lista",
              detail: "Em construção desde ontem",
              state: WORKING,
              opens: "filter",
            },
            {
              title: "Cor do botão no modo escuro",
              detail: "No ar desde segunda-feira",
              state: DONE,
              opens: "button",
            },
          ],
        },
      ],
    },
    access: {
      title: "Acesso ao painel de vendas",
      blocks: [
        {
          kind: "text",
          text: "O acesso está liberado. Abra o painel no computador e confira os seus relatórios.",
        },
        {
          kind: "question",
          text: "O pedido está resolvido?",
          answers: [
            { label: "Está resolvido", result: "O pedido está fechado.", state: DONE },
            {
              label: "Ainda não",
              result: "O pedido voltou para a equipe.",
              state: WORKING,
            },
          ],
        },
      ],
    },
    filter: {
      title: "Filtro por data na lista",
      blocks: [
        {
          kind: "list",
          title: "Andamento",
          rows: [
            { title: "Pedido recebido", detail: "21 de dezembro", state: DONE },
            { title: "Em construção", detail: "Desde ontem", state: WORKING },
            { title: "No ar" },
          ],
        },
      ],
      composer: {
        placeholder: "Comente neste pedido",
        from: "Própolis",
        reply: "O seu comentário está no pedido.",
      },
    },
    button: {
      title: "Cor do botão no modo escuro",
      blocks: [
        {
          kind: "text",
          text: "O botão tem mais contraste no modo escuro. A mudança está no ar desde segunda-feira.",
        },
      ],
    },
  },
};

const REVOADA: DemoTool = {
  home: "rooms",
  screens: {
    rooms: {
      title: "Salas",
      blocks: [
        {
          kind: "list",
          rows: [
            { title: "Praça", detail: "Marina e Caio estão aqui", opens: "square" },
            { title: "Foco", detail: "Lívia está aqui, em silêncio", opens: "focus" },
            { title: "Café", detail: "Vazia", opens: "coffee" },
          ],
        },
      ],
    },
    square: {
      title: "Praça",
      blocks: [
        {
          kind: "list",
          title: "Na sala",
          rows: [
            { title: "Marina Prado", detail: "Falando" },
            { title: "Caio Nunes", detail: "Ouvindo" },
          ],
        },
        {
          kind: "question",
          text: "Como você quer entrar?",
          answers: [
            {
              label: "Com o microfone aberto",
              result: "Você está na Praça, com o microfone aberto.",
              state: { label: "Você está aqui", tone: "done" },
            },
            {
              label: "Só para ouvir",
              result: "Você está na Praça, só para ouvir.",
              state: { label: "Você está aqui", tone: "done" },
            },
          ],
        },
      ],
    },
    focus: {
      title: "Foco",
      blocks: [
        {
          kind: "list",
          title: "Na sala",
          rows: [{ title: "Lívia Teles", detail: "Microfone fechado" }],
        },
        {
          kind: "question",
          text: "Entrar em silêncio?",
          answers: [
            {
              label: "Entrar",
              result: "Você está na sala Foco, com o microfone fechado.",
              state: { label: "Você está aqui", tone: "done" },
            },
          ],
        },
      ],
    },
    coffee: {
      title: "Café",
      blocks: [
        { kind: "text", text: "A sala está vazia. Quem entra primeiro chama os outros." },
        {
          kind: "question",
          text: "Abrir a sala?",
          answers: [
            {
              label: "Abrir e chamar a equipe",
              result: "A sala está aberta e a equipe recebeu o convite.",
              state: { label: "Você está aqui", tone: "done" },
            },
          ],
        },
      ],
    },
  },
};

const SCREENS: Record<ToolId, DemoTool> = {
  hive: HIVE,
  polen: POLEN,
  zumzum: ZUMZUM,
  favo: FAVO,
  colmeia: COLMEIA,
  propolis: PROPOLIS,
  revoada: REVOADA,
};

const withoutDemo = (tool: ToolId): DemoTool => ({
  home: "start",
  screens: {
    start: {
      title: TOOLS[tool].name,
      blocks: [{ kind: "text", text: "Esta ferramenta não tem demonstração." }],
    },
  },
});

export const DEMO: Record<ToolId, DemoTool> = Object.fromEntries(
  TOOL_ORDER.map((tool) => [tool, SCREENS[tool] ?? withoutDemo(tool)]),
);

const DEMO_ORIGIN = "https://demo.invalid";

export function demoAddress(tool: ToolId, screen: string): string {
  return `${DEMO_ORIGIN}/${tool}/${screen}`;
}

export function demoPath(tool: ToolId, address: string | null): string[] {
  const { home, screens } = DEMO[tool];
  const prefix = `${DEMO_ORIGIN}/${tool}/`;
  const screen = address?.startsWith(prefix) ? address.slice(prefix.length) : home;
  return screen === home || !screens[screen] ? [home] : [home, screen];
}

const RECENTS: readonly { tool: ToolId; screen: string; minutesAgo: number }[] = [
  { tool: "polen", screen: "week", minutesAgo: 25 },
  { tool: "hive", screen: "invite", minutesAgo: 48 },
  { tool: "propolis", screen: "access", minutesAgo: 75 },
  { tool: "zumzum", screen: "product", minutesAgo: 26 * 60 },
  { tool: "colmeia", screen: "vacation", minutesAgo: 27 * 60 },
  { tool: "favo", screen: "aurora", minutesAgo: 30 * 60 },
];

export function demoRecentPages(now: number): RecentPage[] {
  return RECENTS.filter(({ tool }) => isTool(tool)).flatMap(({ tool, screen, minutesAgo }) => {
    const shown = DEMO[tool].screens[screen];
    return shown
      ? [
          {
            tool,
            title: shown.title,
            url: demoAddress(tool, screen),
            visitedAt: now - minutesAgo * 60_000,
          },
        ]
      : [];
  });
}
