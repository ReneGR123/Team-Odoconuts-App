import {
  Parasol,
  SportShoe,
  Clock,
  CircleDollarSign,
  TentTree,
  House,
  PencilRuler,
  UserRound,
  UserRoundGroup,
  GraduationCap,
  Palette,
  Sun,
  Moon,
  Cookie,
} from "lucide-react";

export const tagCatalog = [
  { slug: "relaxing", label: "Relaxing", Icon: Parasol, color: "#7C5CE0" },
  { slug: "active", label: "Active", Icon: SportShoe, color: "#E65A45" },

  { slug: "open-24-7", label: "24/7", Icon: Clock, color: "#3F82C4", group: "time" },
  { slug: "daytime", label: "Daytime", Icon: Sun, color: "#F6B73C", group: "time" },
  { slug: "nighttime", label: "Nighttime", Icon: Moon, color: "#5969C9", group: "time" },

  { slug: "free", label: "Free", Icon: CircleDollarSign, color: "#39A768", group: "price" },
  { slug: "cost-low", label: "$", Icon: CircleDollarSign, color: "#8CBF62", group: "price" },
  { slug: "cost-mid", label: "$$", Icon: CircleDollarSign, color: "#D6983F", group: "price" },
  { slug: "cost-high", label: "$$$", Icon: CircleDollarSign, color: "#D15A4A", group: "price" },

  { slug: "outdoors", label: "Outdoors", Icon: TentTree, color: "#438E50" },
  { slug: "indoors", label: "Indoors", Icon: House, color: "#6872CB" },
  { slug: "crafty", label: "Crafty", Icon: PencilRuler, color: "#C361A5" },
  { slug: "solo", label: "Solo", Icon: UserRound, color: "#5F86AA" },
  { slug: "group", label: "Group", Icon: UserRoundGroup, color: "#5E9C8A" },
  { slug: "educational", label: "Educational", Icon: GraduationCap, color: "#4A7ACC" },
  { slug: "artistic", label: "Artistic", Icon: Palette, color: "#D26A91" },
  { slug: "food", label: "Food", Icon: Cookie, color: "#C47B44" },
];