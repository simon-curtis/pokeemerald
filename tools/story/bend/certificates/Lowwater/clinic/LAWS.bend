import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(18, 27, 40, 36, 12568, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(19, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(18, 27, 19, 27) == True{} : Bool}

law cell_2:
  {Model.cell(20, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(19, 27, 20, 27) == True{} : Bool}

law cell_3:
  {Model.cell(21, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(20, 27, 21, 27) == True{} : Bool}

law cell_4:
  {Model.cell(22, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(21, 27, 22, 27) == True{} : Bool}

law cell_5:
  {Model.cell(23, 27, 40, 36, 12569, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(22, 27, 23, 27) == True{} : Bool}
