import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, MessageCircle, Volume2, Target } from "lucide-react";

interface ProgressPageProps {
  onBack: () => void;
}

export const ProgressPage = ({ onBack }: ProgressPageProps) => {
  const metrics = [
    {
      title: "Confidence Level",
      value: "78%",
      change: "+12%",
      icon: TrendingUp,
      color: "text-success",
    },
    {
      title: "Clarity Score",
      value: "85%", 
      change: "+8%",
      icon: MessageCircle,
      color: "text-primary",
    },
    {
      title: "Filler Words",
      value: "6",
      change: "-4",
      icon: Volume2,
      color: "text-warning",
    },
    {
      title: "Next Goal",
      value: "90%",
      change: "Target",
      icon: Target,
      color: "text-muted-foreground",
    },
  ];

  const coachNotes = [
    "Great improvement in vocal pacing during the presentation opener",
    "Consider using more pauses for emphasis when making key points", 
    "Body language showed increased confidence compared to last session",
    "Work on reducing 'um' and 'uh' in technical explanations",
  ];

  return (
    <motion.div
      className="w-full max-w-4xl mx-auto space-y-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="text-center space-y-4">
        <motion.h1
          className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Session Complete!
        </motion.h1>
        <motion.p
          className="text-muted-foreground text-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Here's how you performed in today's communication session
        </motion.p>
      </div>

      {/* Metrics Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, staggerChildren: 0.1 }}
      >
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <motion.div
              key={metric.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
            >
              <Card className="relative overflow-hidden bg-gradient-to-br from-card to-card/50 border-border/50">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {metric.title}
                  </CardTitle>
                  <Icon className={`h-4 w-4 ${metric.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metric.value}</div>
                  <Badge
                    variant="secondary"
                    className="mt-2 text-xs bg-success/10 text-success border-success/20"
                  >
                    {metric.change}
                  </Badge>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Coach Notes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <Card className="bg-gradient-to-br from-card to-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="text-xl">Coach Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {coachNotes.map((note, index) => (
              <motion.div
                key={index}
                className="flex items-start space-x-3 p-4 rounded-lg bg-muted/30"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1 + index * 0.1 }}
              >
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                <p className="text-sm leading-relaxed">{note}</p>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* Action Button */}
      <motion.div
        className="flex justify-center pt-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        <Button
          onClick={onBack}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg"
        >
          Start New Session
        </Button>
      </motion.div>
    </motion.div>
  );
};