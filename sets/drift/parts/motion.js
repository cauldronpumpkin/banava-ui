  // Drift's own motion.
  style("drift", `
:where(:root){--drift-spring:cubic-bezier(.3,1.4,.5,1);--drift-glide:cubic-bezier(.2,.9,.25,1)}
@supports (transition-timing-function:linear(0,1)){:where(:root){--drift-spring:linear(0,.083,.269,.486,.689,.852,.968,1.04,1.075,1.084,1.076,1.06,1.042,1.025,1.012,1.002,.996,.994,.993,.994,.995,.997,1);--drift-glide:linear(0,.053,.176,.327,.479,.616,.732,.825,.895,.945,.979,1,1.013,1.018,1.02,1.019,1.016,1.013,1.01,1.008,1.005,1.003,1)}}
@property --_l{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_r{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_t{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_b{syntax:"<length-percentage>";inherits:false;initial-value:0px}
@property --_h{syntax:"<length-percentage>";inherits:true;initial-value:0px}
@property --_pull{syntax:"<length>";inherits:true;initial-value:0px}`);
